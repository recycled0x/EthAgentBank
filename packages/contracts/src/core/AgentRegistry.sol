// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IAgentRegistry} from "../interfaces/IAgentRegistry.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

contract AgentRegistry is IAgentRegistry, OwnableUpgradeable, UUPSUpgradeable {
    mapping(bytes32 => AgentInfo) private _agents;
    bytes32[] private _agentIds;

    error AgentAlreadyExists();
    error AgentNotFound();
    error NotAgentOwner();
    error AgentNotActive();

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address owner_) external initializer {
        __Ownable_init(owner_);
    }

    function registerAgent(bytes32 agentId, address operator, string calldata metadata) external {
        if (_agents[agentId].registeredAt != 0) revert AgentAlreadyExists();

        _agents[agentId] = AgentInfo({
            owner: msg.sender,
            operator: operator,
            active: true,
            metadata: metadata,
            registeredAt: block.timestamp
        });
        _agentIds.push(agentId);

        emit AgentRegistered(agentId, msg.sender, operator);
    }

    function deactivateAgent(bytes32 agentId) external {
        _requireAgentOwner(agentId);
        _agents[agentId].active = false;
        emit AgentDeactivated(agentId);
    }

    function updateOperator(bytes32 agentId, address newOperator) external {
        _requireAgentOwner(agentId);
        _agents[agentId].operator = newOperator;
        emit OperatorUpdated(agentId, newOperator);
    }

    function isAuthorized(bytes32 agentId, address caller) external view returns (bool) {
        AgentInfo storage info = _agents[agentId];
        if (!info.active) return false;
        return caller == info.owner || caller == info.operator;
    }

    function getAgent(bytes32 agentId) external view returns (AgentInfo memory) {
        if (_agents[agentId].registeredAt == 0) revert AgentNotFound();
        return _agents[agentId];
    }

    function isActive(bytes32 agentId) external view returns (bool) {
        return _agents[agentId].active && _agents[agentId].registeredAt != 0;
    }

    function getAgentCount() external view returns (uint256) {
        return _agentIds.length;
    }

    function getAgentIdAt(uint256 index) external view returns (bytes32) {
        return _agentIds[index];
    }

    function _requireAgentOwner(bytes32 agentId) internal view {
        if (_agents[agentId].registeredAt == 0) revert AgentNotFound();
        if (_agents[agentId].owner != msg.sender) revert NotAgentOwner();
    }

    function _authorizeUpgrade(address) internal override onlyOwner {}
}
