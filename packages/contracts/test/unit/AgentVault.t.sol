// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console2} from "forge-std/Test.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {AgentRegistry} from "../../src/core/AgentRegistry.sol";
import {AgentVault} from "../../src/core/AgentVault.sol";
import {YieldRouter} from "../../src/core/YieldRouter.sol";
import {MockERC20} from "../mocks/MockERC20.sol";
import {MockProtocolAdapter} from "../mocks/MockProtocolAdapter.sol";

contract AgentVaultTest is Test {
    AgentRegistry public registry;
    AgentVault public vault;
    YieldRouter public yieldRouter;
    MockERC20 public usdc;
    MockProtocolAdapter public adapter;

    address public owner = makeAddr("owner");
    address public operator = makeAddr("operator");
    bytes32 public agentId = keccak256("agent-1");

    function setUp() public {
        // Deploy mock token
        usdc = new MockERC20("USD Coin", "USDC", 6);

        // Deploy registry
        AgentRegistry registryImpl = new AgentRegistry();
        ERC1967Proxy registryProxy =
            new ERC1967Proxy(address(registryImpl), abi.encodeCall(AgentRegistry.initialize, (owner)));
        registry = AgentRegistry(address(registryProxy));

        // Deploy yield router
        yieldRouter = new YieldRouter();

        // Deploy vault
        AgentVault vaultImpl = new AgentVault();
        ERC1967Proxy vaultProxy = new ERC1967Proxy(
            address(vaultImpl),
            abi.encodeCall(AgentVault.initialize, (owner, address(registry), address(yieldRouter)))
        );
        vault = AgentVault(payable(address(vaultProxy)));

        // Deploy mock adapter
        adapter = new MockProtocolAdapter("MockProtocol");
        adapter.setSupported(address(usdc), true);
        adapter.setBorrowSupported(address(usdc), true);
        adapter.setSupplyRate(address(usdc), 5e16); // 5%
        adapter.setBorrowRate(address(usdc), 8e16); // 8%

        // Setup adapter and token in vault
        vm.startPrank(owner);
        vault.addAdapter(address(adapter));
        vault.setSupportedToken(address(usdc), true);
        vm.stopPrank();

        // Register agent
        vm.prank(operator);
        registry.registerAgent(agentId, operator, "test-agent");

        // Mint USDC to operator
        usdc.mint(operator, 10_000e6);
        vm.prank(operator);
        usdc.approve(address(vault), type(uint256).max);
    }

    function test_Deposit() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        AgentVault.Position memory pos = vault.getAgentPosition(agentId, address(usdc));
        assertEq(pos.deposited, 1000e6);
        assertEq(vault.getTotalDeposits(address(usdc)), 1000e6);
    }

    function test_Withdraw() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        vm.prank(operator);
        vault.withdraw(agentId, address(usdc), 500e6);

        AgentVault.Position memory pos = vault.getAgentPosition(agentId, address(usdc));
        assertEq(pos.deposited, 500e6);
    }

    function test_WithdrawInsufficientBalance() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        vm.prank(operator);
        vm.expectRevert(AgentVault.InsufficientBalance.selector);
        vault.withdraw(agentId, address(usdc), 2000e6);
    }

    function test_Borrow() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        // 75% LTV = max 750 USDC borrow
        vm.prank(operator);
        vault.borrow(agentId, address(usdc), 700e6);

        AgentVault.Position memory pos = vault.getAgentPosition(agentId, address(usdc));
        assertEq(pos.borrowed, 700e6);
    }

    function test_BorrowExceedsLTV() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        vm.prank(operator);
        vm.expectRevert(AgentVault.InsufficientCollateral.selector);
        vault.borrow(agentId, address(usdc), 800e6);
    }

    function test_Repay() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        vm.prank(operator);
        vault.borrow(agentId, address(usdc), 500e6);

        // Approve repay
        vm.prank(operator);
        vault.repay(agentId, address(usdc), 500e6);

        AgentVault.Position memory pos = vault.getAgentPosition(agentId, address(usdc));
        assertEq(pos.borrowed, 0);
    }

    function test_AllocateToProtocol() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        vm.prank(owner);
        vault.allocateToProtocol(address(usdc), address(adapter), 500e6);

        assertEq(adapter.balances(address(usdc)), 500e6);
        assertEq(vault.getIdleBalance(address(usdc)), 500e6);
    }

    function test_WithdrawPullsFromProtocol() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        // Allocate all to protocol
        vm.prank(owner);
        vault.allocateToProtocol(address(usdc), address(adapter), 1000e6);
        assertEq(vault.getIdleBalance(address(usdc)), 0);

        // Withdraw should pull from protocol
        vm.prank(operator);
        vault.withdraw(agentId, address(usdc), 500e6);

        assertEq(adapter.balances(address(usdc)), 500e6);
    }

    function test_Unauthorized() public {
        address random = makeAddr("random");

        vm.prank(random);
        vm.expectRevert(AgentVault.Unauthorized.selector);
        vault.deposit(agentId, address(usdc), 1000e6);
    }

    function test_WithdrawBlockedByCollateral() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        vm.prank(operator);
        vault.borrow(agentId, address(usdc), 700e6);

        // Can't withdraw more than what keeps collateral ratio
        // 700 borrow requires 700 / 0.75 = 933 deposit
        vm.prank(operator);
        vm.expectRevert(AgentVault.InsufficientCollateral.selector);
        vault.withdraw(agentId, address(usdc), 100e6);
    }

    function test_AutoAllocate() public {
        vm.prank(operator);
        vault.deposit(agentId, address(usdc), 1000e6);

        vm.prank(owner);
        vault.autoAllocate(address(usdc), 500e6);

        assertEq(adapter.balances(address(usdc)), 500e6);
    }
}
