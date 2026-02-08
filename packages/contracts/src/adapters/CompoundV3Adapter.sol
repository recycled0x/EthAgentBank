// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseAdapter} from "./BaseAdapter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {TokenHelper} from "../libraries/TokenHelper.sol";

interface IComet {
    function supply(address asset, uint256 amount) external;
    function withdraw(address asset, uint256 amount) external;
    function balanceOf(address account) external view returns (uint256);
    function getSupplyRate(uint256 utilization) external view returns (uint64);
    function getBorrowRate(uint256 utilization) external view returns (uint64);
    function getUtilization() external view returns (uint256);
    function baseToken() external view returns (address);
}

contract CompoundV3Adapter is BaseAdapter {
    using SafeERC20 for IERC20;

    IComet public immutable comet;

    /// @dev Compound V3 cUSDCv3 on Base — USDC only
    constructor(address _vault, address _owner, address _comet) BaseAdapter(_vault, _owner) {
        comet = IComet(_comet);
    }

    function deposit(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(address(comet), amount);
        comet.supply(token, amount);
    }

    function withdraw(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        comet.withdraw(token, amount);
        IERC20(token).safeTransfer(msg.sender, amount);
    }

    function borrow(address, uint256) external pure override {
        revert UnsupportedAsset();
    }

    function repay(address, uint256) external pure override {
        revert UnsupportedAsset();
    }

    function getSupplyRate(address token) external view override returns (uint256) {
        if (!supportsAsset(token)) return 0;
        uint256 utilization = comet.getUtilization();
        // Compound returns rate per second, convert to annualized 1e18
        uint256 ratePerSecond = comet.getSupplyRate(utilization);
        return ratePerSecond * 365 days;
    }

    function getBorrowRate(address token) external view override returns (uint256) {
        if (!supportsAsset(token)) return 0;
        uint256 utilization = comet.getUtilization();
        uint256 ratePerSecond = comet.getBorrowRate(utilization);
        return ratePerSecond * 365 days;
    }

    function getDepositBalance(address) external view override returns (uint256) {
        return comet.balanceOf(address(this));
    }

    function supportsAsset(address token) public pure override returns (bool) {
        return token == TokenHelper.USDC;
    }

    function supportsBorrow(address) external pure override returns (bool) {
        return false;
    }

    function protocolName() external pure override returns (string memory) {
        return "Compound V3";
    }
}
