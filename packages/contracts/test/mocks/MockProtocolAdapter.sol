// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IProtocolAdapter} from "../../src/interfaces/IProtocolAdapter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract MockProtocolAdapter is IProtocolAdapter {
    using SafeERC20 for IERC20;

    string private _name;
    mapping(address => uint256) public supplyRates;
    mapping(address => uint256) public borrowRates;
    mapping(address => uint256) public balances;
    mapping(address => bool) public supported;
    mapping(address => bool) public borrowSupported;

    constructor(string memory name_) {
        _name = name_;
    }

    function setSupplyRate(address token, uint256 rate) external {
        supplyRates[token] = rate;
    }

    function setBorrowRate(address token, uint256 rate) external {
        borrowRates[token] = rate;
    }

    function setSupported(address token, bool _supported) external {
        supported[token] = _supported;
    }

    function setBorrowSupported(address token, bool _supported) external {
        borrowSupported[token] = _supported;
    }

    function deposit(address token, uint256 amount) external override {
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        balances[token] += amount;
    }

    function withdraw(address token, uint256 amount) external override {
        balances[token] -= amount;
        IERC20(token).safeTransfer(msg.sender, amount);
    }

    function borrow(address token, uint256 amount) external override {
        IERC20(token).safeTransfer(msg.sender, amount);
    }

    function repay(address token, uint256 amount) external override {
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
    }

    function getSupplyRate(address token) external view override returns (uint256) {
        return supplyRates[token];
    }

    function getBorrowRate(address token) external view override returns (uint256) {
        return borrowRates[token];
    }

    function getDepositBalance(address token) external view override returns (uint256) {
        return balances[token];
    }

    function supportsAsset(address token) external view override returns (bool) {
        return supported[token];
    }

    function supportsBorrow(address token) external view override returns (bool) {
        return borrowSupported[token];
    }

    function protocolName() external view override returns (string memory) {
        return _name;
    }
}
