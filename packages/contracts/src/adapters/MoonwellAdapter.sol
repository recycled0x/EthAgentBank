// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BaseAdapter} from "./BaseAdapter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {TokenHelper} from "../libraries/TokenHelper.sol";

interface IMToken {
    function mint(uint256 mintAmount) external returns (uint256);
    function redeem(uint256 redeemTokens) external returns (uint256);
    function redeemUnderlying(uint256 redeemAmount) external returns (uint256);
    function borrow(uint256 borrowAmount) external returns (uint256);
    function repayBorrow(uint256 repayAmount) external returns (uint256);
    function balanceOf(address owner) external view returns (uint256);
    function balanceOfUnderlying(address owner) external returns (uint256);
    function supplyRatePerTimestamp() external view returns (uint256);
    function borrowRatePerTimestamp() external view returns (uint256);
    function exchangeRateCurrent() external returns (uint256);
    function exchangeRateStored() external view returns (uint256);
    function underlying() external view returns (address);
}

interface IMoonwellComptroller {
    function enterMarkets(address[] calldata mTokens) external returns (uint256[] memory);
}

contract MoonwellAdapter is BaseAdapter {
    using SafeERC20 for IERC20;

    IMoonwellComptroller public immutable comptroller;

    /// @dev token => mToken mapping
    mapping(address => address) public mTokens;
    mapping(address => bool) public hasToken;

    event MTokenSet(address indexed token, address indexed mToken);

    constructor(address _vault, address _owner, address _comptroller) BaseAdapter(_vault, _owner) {
        comptroller = IMoonwellComptroller(_comptroller);
    }

    function setMToken(address token, address mToken) external onlyOwner {
        mTokens[token] = mToken;
        hasToken[token] = true;

        // Enter market for borrowing
        address[] memory markets = new address[](1);
        markets[0] = mToken;
        comptroller.enterMarkets(markets);

        emit MTokenSet(token, mToken);
    }

    function deposit(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        address mToken = mTokens[token];

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(mToken, amount);
        IMToken(mToken).mint(amount);
    }

    function withdraw(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        address mToken = mTokens[token];

        IMToken(mToken).redeemUnderlying(amount);
        IERC20(token).safeTransfer(msg.sender, amount);
    }

    function borrow(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        address mToken = mTokens[token];

        IMToken(mToken).borrow(amount);
        IERC20(token).safeTransfer(msg.sender, amount);
    }

    function repay(address token, uint256 amount) external override onlyVault {
        _ensureSupported(token);
        address mToken = mTokens[token];

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(mToken, amount);
        IMToken(mToken).repayBorrow(amount);
    }

    function getSupplyRate(address token) external view override returns (uint256) {
        if (!hasToken[token]) return 0;
        // Moonwell returns rate per timestamp (per second), annualize it
        uint256 ratePerSecond = IMToken(mTokens[token]).supplyRatePerTimestamp();
        return ratePerSecond * 365 days;
    }

    function getBorrowRate(address token) external view override returns (uint256) {
        if (!hasToken[token]) return 0;
        uint256 ratePerSecond = IMToken(mTokens[token]).borrowRatePerTimestamp();
        return ratePerSecond * 365 days;
    }

    function getDepositBalance(address token) external view override returns (uint256) {
        if (!hasToken[token]) return 0;
        IMToken mToken = IMToken(mTokens[token]);
        uint256 mBalance = mToken.balanceOf(address(this));
        uint256 exchangeRate = mToken.exchangeRateStored();
        return (mBalance * exchangeRate) / 1e18;
    }

    function supportsAsset(address token) public view override returns (bool) {
        return hasToken[token];
    }

    function supportsBorrow(address token) external view override returns (bool) {
        return hasToken[token];
    }

    function protocolName() external pure override returns (string memory) {
        return "Moonwell";
    }
}
