// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IAgentVault {
    struct Position {
        uint256 deposited;
        uint256 borrowed;
    }

    event Deposited(bytes32 indexed agentId, address indexed token, uint256 amount);
    event Withdrawn(bytes32 indexed agentId, address indexed token, uint256 amount);
    event Borrowed(bytes32 indexed agentId, address indexed token, uint256 amount);
    event Repaid(bytes32 indexed agentId, address indexed token, uint256 amount);
    event AllocatedToProtocol(address indexed token, address indexed adapter, uint256 amount);
    event WithdrawnFromProtocol(address indexed token, address indexed adapter, uint256 amount);

    function deposit(bytes32 agentId, address token, uint256 amount) external;
    function depositETH(bytes32 agentId) external payable;
    function withdraw(bytes32 agentId, address token, uint256 amount) external;
    function borrow(bytes32 agentId, address token, uint256 amount) external;
    function repay(bytes32 agentId, address token, uint256 amount) external;

    function allocateToProtocol(address token, address adapter, uint256 amount) external;
    function withdrawFromProtocol(address token, address adapter, uint256 amount) external;
    function autoAllocate(address token, uint256 amount) external;

    function getAgentPosition(bytes32 agentId, address token) external view returns (Position memory);
    function getIdleBalance(address token) external view returns (uint256);
    function getTotalDeposits(address token) external view returns (uint256);
    function getTotalBorrows(address token) external view returns (uint256);
}
