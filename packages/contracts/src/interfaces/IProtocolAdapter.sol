// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IProtocolAdapter {
    /// @notice Deposit tokens into the protocol
    function deposit(address token, uint256 amount) external;

    /// @notice Withdraw tokens from the protocol
    function withdraw(address token, uint256 amount) external;

    /// @notice Borrow tokens from the protocol
    function borrow(address token, uint256 amount) external;

    /// @notice Repay borrowed tokens
    function repay(address token, uint256 amount) external;

    /// @notice Get current supply APR (scaled by 1e18)
    function getSupplyRate(address token) external view returns (uint256);

    /// @notice Get current borrow APR (scaled by 1e18)
    function getBorrowRate(address token) external view returns (uint256);

    /// @notice Get balance deposited in the protocol for a token
    function getDepositBalance(address token) external view returns (uint256);

    /// @notice Check if the adapter supports supplying a given asset
    function supportsAsset(address token) external view returns (bool);

    /// @notice Check if the adapter supports borrowing a given asset
    function supportsBorrow(address token) external view returns (bool);

    /// @notice Get the protocol name
    function protocolName() external view returns (string memory);
}
