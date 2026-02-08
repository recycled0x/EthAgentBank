// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console2} from "forge-std/Test.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {AgentRegistry} from "../../src/core/AgentRegistry.sol";

contract AgentRegistryTest is Test {
    AgentRegistry public registry;

    address public owner = makeAddr("owner");
    address public operator = makeAddr("operator");
    address public user = makeAddr("user");
    bytes32 public agentId = keccak256("agent-1");

    function setUp() public {
        AgentRegistry impl = new AgentRegistry();
        ERC1967Proxy proxy = new ERC1967Proxy(address(impl), abi.encodeCall(AgentRegistry.initialize, (owner)));
        registry = AgentRegistry(address(proxy));
    }

    function test_RegisterAgent() public {
        vm.prank(user);
        registry.registerAgent(agentId, operator, "test-agent");

        AgentRegistry.AgentInfo memory info = registry.getAgent(agentId);
        assertEq(info.owner, user);
        assertEq(info.operator, operator);
        assertTrue(info.active);
        assertEq(info.metadata, "test-agent");
        assertGt(info.registeredAt, 0);
    }

    function test_RevertDuplicateRegistration() public {
        vm.prank(user);
        registry.registerAgent(agentId, operator, "test-agent");

        vm.prank(user);
        vm.expectRevert(AgentRegistry.AgentAlreadyExists.selector);
        registry.registerAgent(agentId, operator, "test-agent-2");
    }

    function test_IsAuthorized() public {
        vm.prank(user);
        registry.registerAgent(agentId, operator, "test-agent");

        assertTrue(registry.isAuthorized(agentId, user));
        assertTrue(registry.isAuthorized(agentId, operator));
        assertFalse(registry.isAuthorized(agentId, makeAddr("random")));
    }

    function test_DeactivateAgent() public {
        vm.prank(user);
        registry.registerAgent(agentId, operator, "test-agent");

        vm.prank(user);
        registry.deactivateAgent(agentId);

        assertFalse(registry.isActive(agentId));
        assertFalse(registry.isAuthorized(agentId, user));
    }

    function test_UpdateOperator() public {
        vm.prank(user);
        registry.registerAgent(agentId, operator, "test-agent");

        address newOperator = makeAddr("newOperator");
        vm.prank(user);
        registry.updateOperator(agentId, newOperator);

        assertTrue(registry.isAuthorized(agentId, newOperator));
        assertFalse(registry.isAuthorized(agentId, operator));
    }

    function test_RevertNotOwner() public {
        vm.prank(user);
        registry.registerAgent(agentId, operator, "test-agent");

        vm.prank(makeAddr("random"));
        vm.expectRevert(AgentRegistry.NotAgentOwner.selector);
        registry.deactivateAgent(agentId);
    }

    function test_GetAgentCount() public {
        assertEq(registry.getAgentCount(), 0);

        vm.prank(user);
        registry.registerAgent(agentId, operator, "test-agent");
        assertEq(registry.getAgentCount(), 1);

        vm.prank(user);
        registry.registerAgent(keccak256("agent-2"), operator, "test-agent-2");
        assertEq(registry.getAgentCount(), 2);
    }
}
