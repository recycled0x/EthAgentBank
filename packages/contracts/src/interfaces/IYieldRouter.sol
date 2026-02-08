// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IYieldRouter {
    struct RateInfo {
        address adapter;
        string protocolName;
        uint256 supplyRate;
        uint256 borrowRate;
    }

    function getBestSupplyAdapter(address token, address[] calldata adapters) external view returns (address best);
    function getBestBorrowAdapter(address token, address[] calldata adapters) external view returns (address best);
    function getAllRates(address token, address[] calldata adapters) external view returns (RateInfo[] memory);
}
