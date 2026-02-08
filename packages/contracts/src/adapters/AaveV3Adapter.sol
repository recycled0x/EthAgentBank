// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseAdapter} from "./BaseAdapter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {TokenHelper} from "../libraries/TokenHelper.sol";

struct ReserveData {
    uint256 configuration;
    uint128 liquidityIndex;
    uint128 currentLiquidityRate;
    uint128 variableBorrowIndex;
    uint128 currentVariableBorrowRate;
    uint128 currentStableBorrowRate;
    uint40 lastUpdateTimestamp;
    uint16 id;
    address aTokenAddress;
    address stableDebtTokenAddress;
    address variableDebtTokenAddress;
    address interestRateStrategyAddress;
    uint128 accruedToTreasury;
    uint128 unbacked;
    uint128 isolationModeTotalDebt;
}

interface IAaveV3Pool {
    function supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode) external;
    function withdraw(address asset, uint256 amount, address to) external returns (uint256);
    function borrow(address asset, uint256 amount, uint256 interestRateMode, uint16 referralCode, address onBehalfOf)
        external;
    function repay(address asset, uint256 amount, uint256 interestRateMode, address onBehalfOf)
        external
        returns (uint256);
    function getReserveData(address asset) external view returns (ReserveData memory);
}

contract AaveV3Adapter is BaseAdapter {
    using SafeERC20 for IERC20;

    IAaveV3Pool public immutable pool;

    constructor(address _vault, address _owner, address _pool) BaseAdapter(_vault, _owner) {
        pool = IAaveV3Pool(_pool);
    }

    function deposit(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(address(pool), amount);
        pool.supply(token, amount, address(this), 0);
    }

    function withdraw(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        pool.withdraw(token, amount, msg.sender);
    }

    function borrow(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        pool.borrow(token, amount, 2, 0, address(this));
        IERC20(token).safeTransfer(msg.sender, amount);
    }

    function repay(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(address(pool), amount);
        pool.repay(token, amount, 2, address(this));
    }

    function getSupplyRate(address token) external view override returns (uint256) {
        ReserveData memory data = pool.getReserveData(token);
        // Aave returns rate as ray (1e27), convert to 1e18
        return uint256(data.currentLiquidityRate) / 1e9;
    }

    function getBorrowRate(address token) external view override returns (uint256) {
        ReserveData memory data = pool.getReserveData(token);
        return uint256(data.currentVariableBorrowRate) / 1e9;
    }

    function getDepositBalance(address token) external view override returns (uint256) {
        ReserveData memory data = pool.getReserveData(token);
        return IERC20(data.aTokenAddress).balanceOf(address(this));
    }

    function supportsAsset(address token) public pure override returns (bool) {
        return TokenHelper.isSupportedToken(token);
    }

    function supportsBorrow(address token) external pure override returns (bool) {
        return TokenHelper.isSupportedToken(token);
    }

    function protocolName() external pure override returns (string memory) {
        return "Aave V3";
    }
}
