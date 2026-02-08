// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseAdapter} from "./BaseAdapter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {TokenHelper} from "../libraries/TokenHelper.sol";

/// @dev Morpho Blue market ID struct
struct MarketParams {
    address loanToken;
    address collateralToken;
    address oracle;
    address irm;
    uint256 lltv;
}

interface IMorpho {
    function supply(MarketParams memory marketParams, uint256 assets, uint256 shares, address onBehalf, bytes memory data)
        external
        returns (uint256 assetsSupplied, uint256 sharesSupplied);
    function withdraw(
        MarketParams memory marketParams,
        uint256 assets,
        uint256 shares,
        address onBehalf,
        address receiver
    ) external returns (uint256 assetsWithdrawn, uint256 sharesWithdrawn);
    function borrow(
        MarketParams memory marketParams,
        uint256 assets,
        uint256 shares,
        address onBehalf,
        address receiver
    ) external returns (uint256 assetsBorrowed, uint256 sharesBorrowed);
    function repay(MarketParams memory marketParams, uint256 assets, uint256 shares, address onBehalf, bytes memory data)
        external
        returns (uint256 assetsRepaid, uint256 sharesRepaid);
    function position(bytes32 id, address user)
        external
        view
        returns (uint256 supplyShares, uint128 borrowShares, uint128 collateral);
    function market(bytes32 id)
        external
        view
        returns (
            uint128 totalSupplyAssets,
            uint128 totalSupplyShares,
            uint128 totalBorrowAssets,
            uint128 totalBorrowShares,
            uint128 lastUpdate,
            uint128 fee
        );
}

contract MorphoAdapter is BaseAdapter {
    using SafeERC20 for IERC20;

    IMorpho public immutable morpho;

    /// @dev Market params per token (set by owner)
    mapping(address => MarketParams) public marketParams;
    mapping(address => bytes32) public marketIds;
    mapping(address => bool) public hasMarket;

    event MarketSet(address indexed token, bytes32 marketId);

    constructor(address _vault, address _owner, address _morpho) BaseAdapter(_vault, _owner) {
        morpho = IMorpho(_morpho);
    }

    function setMarket(address token, MarketParams calldata params, bytes32 marketId) external onlyOwner {
        marketParams[token] = params;
        marketIds[token] = marketId;
        hasMarket[token] = true;
        emit MarketSet(token, marketId);
    }

    function deposit(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(address(morpho), amount);
        morpho.supply(marketParams[token], amount, 0, address(this), "");
    }

    function withdraw(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        morpho.withdraw(marketParams[token], amount, 0, address(this), msg.sender);
    }

    function borrow(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        morpho.borrow(marketParams[token], amount, 0, address(this), msg.sender);
    }

    function repay(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(address(morpho), amount);
        morpho.repay(marketParams[token], amount, 0, address(this), "");
    }

    function getSupplyRate(address token) external view override returns (uint256) {
        if (!hasMarket[token]) return 0;
        bytes32 id = marketIds[token];
        (uint128 totalSupplyAssets,, uint128 totalBorrowAssets,,,) = morpho.market(id);
        if (totalSupplyAssets == 0) return 0;
        // Simplified: utilization-based estimate
        uint256 utilization = (uint256(totalBorrowAssets) * 1e18) / uint256(totalSupplyAssets);
        // Base rate ~2% + utilization * 8% (rough approximation)
        return 2e16 + (utilization * 8e16) / 1e18;
    }

    function getBorrowRate(address token) external view override returns (uint256) {
        if (!hasMarket[token]) return 0;
        bytes32 id = marketIds[token];
        (uint128 totalSupplyAssets,, uint128 totalBorrowAssets,,,) = morpho.market(id);
        if (totalSupplyAssets == 0) return 5e16; // 5% default
        uint256 utilization = (uint256(totalBorrowAssets) * 1e18) / uint256(totalSupplyAssets);
        return 3e16 + (utilization * 12e16) / 1e18;
    }

    function getDepositBalance(address token) external view override returns (uint256) {
        if (!hasMarket[token]) return 0;
        bytes32 id = marketIds[token];
        (uint256 supplyShares,,) = morpho.position(id, address(this));
        (uint128 totalSupplyAssets, uint128 totalSupplyShares,,,,) = morpho.market(id);
        if (totalSupplyShares == 0) return 0;
        return (supplyShares * uint256(totalSupplyAssets)) / uint256(totalSupplyShares);
    }

    function supportsAsset(address token) public view override returns (bool) {
        return hasMarket[token];
    }

    function supportsBorrow(address token) external view override returns (bool) {
        return hasMarket[token];
    }

    function protocolName() external pure override returns (string memory) {
        return "Morpho Blue";
    }
}
