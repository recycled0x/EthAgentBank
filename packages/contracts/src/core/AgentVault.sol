// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IAgentVault} from "../interfaces/IAgentVault.sol";
import {IAgentRegistry} from "../interfaces/IAgentRegistry.sol";
import {IProtocolAdapter} from "../interfaces/IProtocolAdapter.sol";
import {IYieldRouter} from "../interfaces/IYieldRouter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {TokenHelper} from "../libraries/TokenHelper.sol";

interface IWETH {
    function deposit() external payable;
    function withdraw(uint256) external;
}

contract AgentVault is IAgentVault, OwnableUpgradeable, UUPSUpgradeable {
    using SafeERC20 for IERC20;

    /// @dev Reentrancy guard storage
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _reentrancyStatus;

    modifier nonReentrant() {
        require(_reentrancyStatus != _ENTERED, "ReentrancyGuard: reentrant call");
        _reentrancyStatus = _ENTERED;
        _;
        _reentrancyStatus = _NOT_ENTERED;
    }

    IAgentRegistry public registry;
    IYieldRouter public yieldRouter;

    /// @dev agentId => token => deposited amount
    mapping(bytes32 => mapping(address => uint256)) public agentDeposits;
    /// @dev agentId => token => borrowed amount
    mapping(bytes32 => mapping(address => uint256)) public agentBorrows;
    /// @dev token => total deposited across all agents
    mapping(address => uint256) public totalDeposits;
    /// @dev token => total borrowed across all agents
    mapping(address => uint256) public totalBorrows;

    /// @dev Registered protocol adapters
    address[] public adapters;
    mapping(address => bool) public isAdapter;

    /// @dev Supported tokens whitelist
    mapping(address => bool) public supportedTokens;

    /// @dev Collateral factor: 75% LTV (7500 / 10000)
    uint256 public constant LTV_BPS = 7500;
    uint256 public constant BPS_DENOMINATOR = 10000;

    error Unauthorized();
    error InsufficientBalance();
    error InsufficientCollateral();
    error InvalidToken();
    error InvalidAdapter();
    error ZeroAmount();

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address owner_, address registry_, address yieldRouter_) external initializer {
        __Ownable_init(owner_);
        _reentrancyStatus = _NOT_ENTERED;
        registry = IAgentRegistry(registry_);
        yieldRouter = IYieldRouter(yieldRouter_);
    }

    // ──────────────────────────────────────────────
    // Admin
    // ──────────────────────────────────────────────

    function setSupportedToken(address token, bool supported) external onlyOwner {
        supportedTokens[token] = supported;
    }

    function addAdapter(address adapter) external onlyOwner {
        if (isAdapter[adapter]) revert InvalidAdapter();
        adapters.push(adapter);
        isAdapter[adapter] = true;
    }

    function setYieldRouter(address _yieldRouter) external onlyOwner {
        yieldRouter = IYieldRouter(_yieldRouter);
    }

    function setRegistry(address _registry) external onlyOwner {
        registry = IAgentRegistry(_registry);
    }

    function getAdapters() external view returns (address[] memory) {
        return adapters;
    }

    // ──────────────────────────────────────────────
    // Deposits
    // ──────────────────────────────────────────────

    function deposit(bytes32 agentId, address token, uint256 amount) external nonReentrant {
        _requireAuthorized(agentId);
        if (!supportedTokens[token]) revert InvalidToken();
        if (amount == 0) revert ZeroAmount();

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        agentDeposits[agentId][token] += amount;
        totalDeposits[token] += amount;

        emit Deposited(agentId, token, amount);
    }

    function depositETH(bytes32 agentId) external payable nonReentrant {
        _requireAuthorized(agentId);
        if (msg.value == 0) revert ZeroAmount();

        IWETH(TokenHelper.WETH).deposit{value: msg.value}();

        agentDeposits[agentId][TokenHelper.WETH] += msg.value;
        totalDeposits[TokenHelper.WETH] += msg.value;

        emit Deposited(agentId, TokenHelper.WETH, msg.value);
    }

    // ──────────────────────────────────────────────
    // Withdrawals
    // ──────────────────────────────────────────────

    function withdraw(bytes32 agentId, address token, uint256 amount) external nonReentrant {
        _requireAuthorized(agentId);
        if (amount == 0) revert ZeroAmount();
        if (agentDeposits[agentId][token] < amount) revert InsufficientBalance();

        // Check remaining collateral covers borrows
        _requireSufficientCollateral(agentId, token, amount);

        // If idle balance is insufficient, pull from protocols
        uint256 idle = IERC20(token).balanceOf(address(this));
        if (idle < amount) {
            _pullFromProtocols(token, amount - idle);
        }

        agentDeposits[agentId][token] -= amount;
        totalDeposits[token] -= amount;

        IERC20(token).safeTransfer(msg.sender, amount);

        emit Withdrawn(agentId, token, amount);
    }

    // ──────────────────────────────────────────────
    // Borrowing
    // ──────────────────────────────────────────────

    function borrow(bytes32 agentId, address token, uint256 amount) external nonReentrant {
        _requireAuthorized(agentId);
        if (!supportedTokens[token]) revert InvalidToken();
        if (amount == 0) revert ZeroAmount();

        // Check collateral ratio after borrow
        uint256 newBorrow = agentBorrows[agentId][token] + amount;
        uint256 maxBorrow = (agentDeposits[agentId][token] * LTV_BPS) / BPS_DENOMINATOR;
        if (newBorrow > maxBorrow) revert InsufficientCollateral();

        // Pull from protocols if needed
        uint256 idle = IERC20(token).balanceOf(address(this));
        if (idle < amount) {
            _pullFromProtocols(token, amount - idle);
        }

        agentBorrows[agentId][token] += amount;
        totalBorrows[token] += amount;

        IERC20(token).safeTransfer(msg.sender, amount);

        emit Borrowed(agentId, token, amount);
    }

    function repay(bytes32 agentId, address token, uint256 amount) external nonReentrant {
        _requireAuthorized(agentId);
        if (amount == 0) revert ZeroAmount();

        uint256 debt = agentBorrows[agentId][token];
        uint256 repayAmount = amount > debt ? debt : amount;

        IERC20(token).safeTransferFrom(msg.sender, address(this), repayAmount);

        agentBorrows[agentId][token] -= repayAmount;
        totalBorrows[token] -= repayAmount;

        emit Repaid(agentId, token, repayAmount);
    }

    // ──────────────────────────────────────────────
    // Protocol allocation (owner only)
    // ──────────────────────────────────────────────

    function allocateToProtocol(address token, address adapter, uint256 amount) external onlyOwner nonReentrant {
        if (!isAdapter[adapter]) revert InvalidAdapter();
        if (amount == 0) revert ZeroAmount();

        IERC20(token).forceApprove(adapter, amount);
        IProtocolAdapter(adapter).deposit(token, amount);

        emit AllocatedToProtocol(token, adapter, amount);
    }

    function withdrawFromProtocol(address token, address adapter, uint256 amount) external onlyOwner nonReentrant {
        if (!isAdapter[adapter]) revert InvalidAdapter();
        if (amount == 0) revert ZeroAmount();

        IProtocolAdapter(adapter).withdraw(token, amount);

        emit WithdrawnFromProtocol(token, adapter, amount);
    }

    function autoAllocate(address token, uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert ZeroAmount();

        address best = yieldRouter.getBestSupplyAdapter(token, adapters);
        if (best == address(0)) revert InvalidAdapter();

        IERC20(token).forceApprove(best, amount);
        IProtocolAdapter(best).deposit(token, amount);

        emit AllocatedToProtocol(token, best, amount);
    }

    // ──────────────────────────────────────────────
    // Views
    // ──────────────────────────────────────────────

    function getAgentPosition(bytes32 agentId, address token) external view returns (Position memory) {
        return Position({deposited: agentDeposits[agentId][token], borrowed: agentBorrows[agentId][token]});
    }

    function getIdleBalance(address token) external view returns (uint256) {
        return IERC20(token).balanceOf(address(this));
    }

    function getTotalDeposits(address token) external view returns (uint256) {
        return totalDeposits[token];
    }

    function getTotalBorrows(address token) external view returns (uint256) {
        return totalBorrows[token];
    }

    // ──────────────────────────────────────────────
    // Internal
    // ──────────────────────────────────────────────

    function _requireAuthorized(bytes32 agentId) internal view {
        if (!registry.isAuthorized(agentId, msg.sender)) revert Unauthorized();
    }

    function _requireSufficientCollateral(bytes32 agentId, address token, uint256 withdrawAmount) internal view {
        uint256 remainingDeposit = agentDeposits[agentId][token] - withdrawAmount;
        uint256 maxBorrow = (remainingDeposit * LTV_BPS) / BPS_DENOMINATOR;
        if (agentBorrows[agentId][token] > maxBorrow) revert InsufficientCollateral();
    }

    function _pullFromProtocols(address token, uint256 needed) internal {
        for (uint256 i = 0; i < adapters.length && needed > 0; i++) {
            IProtocolAdapter adapter = IProtocolAdapter(adapters[i]);
            if (!adapter.supportsAsset(token)) continue;

            uint256 available = adapter.getDepositBalance(token);
            if (available == 0) continue;

            uint256 pullAmount = available >= needed ? needed : available;
            adapter.withdraw(token, pullAmount);
            needed -= pullAmount;
        }
    }

    function _authorizeUpgrade(address) internal override onlyOwner {}

    receive() external payable {}
}
