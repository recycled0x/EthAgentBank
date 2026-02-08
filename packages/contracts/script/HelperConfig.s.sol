// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";

contract HelperConfig is Script {
    struct NetworkConfig {
        address aaveV3Pool;
        address compoundV3Comet;
        address morphoBlue;
        address moonwellComptroller;
        address usdc;
        address usdt;
        address weth;
    }

    function getBaseConfig() public pure returns (NetworkConfig memory) {
        return NetworkConfig({
            aaveV3Pool: 0xA238Dd80C259a72e81d7e4664a9801593F98d1c5,
            compoundV3Comet: 0xb125E6687d4313864e53df431d5425969c15Eb2F,
            morphoBlue: 0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb,
            moonwellComptroller: 0xfBb21d0380beE3312B33c4353c8936a0F13EF26C,
            usdc: 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913,
            usdt: 0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2,
            weth: 0x4200000000000000000000000000000000000006
        });
    }

    function getBaseSepoliaConfig() public pure returns (NetworkConfig memory) {
        // Base Sepolia addresses (may differ - update after verification)
        return NetworkConfig({
            aaveV3Pool: address(0),
            compoundV3Comet: address(0),
            morphoBlue: address(0),
            moonwellComptroller: address(0),
            usdc: address(0),
            usdt: address(0),
            weth: 0x4200000000000000000000000000000000000006
        });
    }
}
