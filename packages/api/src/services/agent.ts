import { v4 as uuidv4 } from "uuid";
import { findAgentById, insertAgent, getAllAgents, type DbAgent } from "./db.js";
import { hashAgentId, registerAgentOnChain } from "./blockchain.js";
import type { Agent, RegisterAgentInput } from "../types/index.js";

function toAgent(row: DbAgent): Agent {
  return {
    agentId: row.agent_id,
    agentIdHash: row.agent_id_hash,
    operator: row.operator,
    apiKey: row.api_key,
    metadata: row.metadata,
    createdAt: row.created_at,
    active: row.active === 1,
  };
}

export async function registerAgent(input: RegisterAgentInput): Promise<Agent> {
  const apiKey = `eab_${uuidv4().replace(/-/g, "")}`;
  const agentIdHash = hashAgentId(input.agentId);

  const existing = findAgentById(input.agentId);
  if (existing) {
    throw new Error("Agent already registered");
  }

  // Register on-chain (will throw if contracts not configured — that's OK for MVP local dev)
  try {
    await registerAgentOnChain(agentIdHash, input.operator as `0x${string}`, input.metadata);
  } catch (err) {
    console.warn("On-chain registration skipped:", (err as Error).message);
  }

  const agent: DbAgent = {
    agent_id: input.agentId,
    agent_id_hash: agentIdHash,
    operator: input.operator,
    api_key: apiKey,
    metadata: input.metadata,
    active: 1,
    created_at: new Date().toISOString(),
  };

  insertAgent(agent);
  return toAgent(agent);
}

export function getAgent(agentId: string): Agent | null {
  const row = findAgentById(agentId);
  if (!row) return null;
  return toAgent(row);
}

export function listAgents(): Agent[] {
  return getAllAgents().map(toAgent);
}
