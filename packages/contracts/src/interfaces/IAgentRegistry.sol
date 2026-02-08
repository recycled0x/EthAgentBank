// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IAgentRegistry {
    struct AgentInfo {
        address owner;
        address operator;
        bool active;
        string metadata;
        uint256 registeredAt;
    }

    event AgentRegistered(bytes32 indexed agentId, address indexed owner, address operator);
    event AgentDeactivated(bytes32 indexed agentId);
    event OperatorUpdated(bytes32 indexed agentId, address indexed newOperator);

    function registerAgent(bytes32 agentId, address operator, string calldata metadata) external;
    function deactivateAgent(bytes32 agentId) external;
    function updateOperator(bytes32 agentId, address newOperator) external;
    function isAuthorized(bytes32 agentId, address caller) external view returns (bool);
    function getAgent(bytes32 agentId) external view returns (AgentInfo memory);
    function isActive(bytes32 agentId) external view returns (bool);
}
