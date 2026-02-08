// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {AgentRegistry} from "../src/core/AgentRegistry.sol";
import {AgentVault} from "../src/core/AgentVault.sol";
import {YieldRouter} from "../src/core/YieldRouter.sol";
import {AaveV3Adapter} from "../src/adapters/AaveV3Adapter.sol";
import {CompoundV3Adapter} from "../src/adapters/CompoundV3Adapter.sol";
import {MorphoAdapter} from "../src/adapters/MorphoAdapter.sol";
import {MoonwellAdapter} from "../src/adapters/MoonwellAdapter.sol";
import {HelperConfig} from "./HelperConfig.s.sol";

contract Deploy is Script {
    function run() external {
        HelperConfig helperConfig = new HelperConfig();
        HelperConfig.NetworkConfig memory config = helperConfig.getBaseConfig();

        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);

        vm.startBroadcast(deployerKey);

        // 1. Deploy YieldRouter (not upgradeable)
        YieldRouter yieldRouter = new YieldRouter();
        console2.log("YieldRouter:", address(yieldRouter));

        // 2. Deploy AgentRegistry (UUPS proxy)
        AgentRegistry registryImpl = new AgentRegistry();
        ERC1967Proxy registryProxy = new ERC1967Proxy(
            address(registryImpl), abi.encodeCall(AgentRegistry.initialize, (deployer))
        );
        AgentRegistry registry = AgentRegistry(address(registryProxy));
        console2.log("AgentRegistry Proxy:", address(registry));

        // 3. Deploy AgentVault (UUPS proxy)
        AgentVault vaultImpl = new AgentVault();
        ERC1967Proxy vaultProxy = new ERC1967Proxy(
            address(vaultImpl),
            abi.encodeCall(AgentVault.initialize, (deployer, address(registry), address(yieldRouter)))
        );
        AgentVault vault = AgentVault(payable(address(vaultProxy)));
        console2.log("AgentVault Proxy:", address(vault));

        // 4. Deploy Adapters
        AaveV3Adapter aaveAdapter = new AaveV3Adapter(address(vault), deployer, config.aaveV3Pool);
        console2.log("AaveV3Adapter:", address(aaveAdapter));

        CompoundV3Adapter compAdapter = new CompoundV3Adapter(address(vault), deployer, config.compoundV3Comet);
        console2.log("CompoundV3Adapter:", address(compAdapter));

        MorphoAdapter morphoAdapter = new MorphoAdapter(address(vault), deployer, config.morphoBlue);
        console2.log("MorphoAdapter:", address(morphoAdapter));

        MoonwellAdapter moonwellAdapter = new MoonwellAdapter(address(vault), deployer, config.moonwellComptroller);
        console2.log("MoonwellAdapter:", address(moonwellAdapter));

        // 5. Register adapters in vault
        vault.addAdapter(address(aaveAdapter));
        vault.addAdapter(address(compAdapter));
        vault.addAdapter(address(morphoAdapter));
        vault.addAdapter(address(moonwellAdapter));

        vm.stopBroadcast();

        console2.log("\n--- Deployment Complete ---");
    }
}
