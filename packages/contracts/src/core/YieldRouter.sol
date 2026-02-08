// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IYieldRouter} from "../interfaces/IYieldRouter.sol";
import {IProtocolAdapter} from "../interfaces/IProtocolAdapter.sol";

contract YieldRouter is IYieldRouter {
    /// @notice Returns the adapter with the highest supply rate for a given token
    function getBestSupplyAdapter(address token, address[] calldata adapters) external view returns (address best) {
        uint256 bestRate = 0;

        for (uint256 i = 0; i < adapters.length; i++) {
            IProtocolAdapter adapter = IProtocolAdapter(adapters[i]);
            if (!adapter.supportsAsset(token)) continue;

            uint256 rate = adapter.getSupplyRate(token);
            if (rate > bestRate) {
                bestRate = rate;
                best = adapters[i];
            }
        }
    }

    /// @notice Returns the adapter with the lowest borrow rate for a given token
    function getBestBorrowAdapter(address token, address[] calldata adapters) external view returns (address best) {
        uint256 bestRate = type(uint256).max;

        for (uint256 i = 0; i < adapters.length; i++) {
            IProtocolAdapter adapter = IProtocolAdapter(adapters[i]);
            if (!adapter.supportsBorrow(token)) continue;

            uint256 rate = adapter.getBorrowRate(token);
            if (rate < bestRate) {
                bestRate = rate;
                best = adapters[i];
            }
        }
    }

    /// @notice Returns supply and borrow rates for all adapters for a given token
    function getAllRates(address token, address[] calldata adapters) external view returns (RateInfo[] memory) {
        RateInfo[] memory rates = new RateInfo[](adapters.length);

        for (uint256 i = 0; i < adapters.length; i++) {
            IProtocolAdapter adapter = IProtocolAdapter(adapters[i]);
            rates[i] = RateInfo({
                adapter: adapters[i],
                protocolName: adapter.protocolName(),
                supplyRate: adapter.supportsAsset(token) ? adapter.getSupplyRate(token) : 0,
                borrowRate: adapter.supportsBorrow(token) ? adapter.getBorrowRate(token) : 0
            });
        }

        return rates;
    }
}
