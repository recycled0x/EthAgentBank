import { getAgentPosition } from "./blockchain.js";
import type { TokenSymbol, Position } from "../types/index.js";

const TOKENS: TokenSymbol[] = ["ETH", "USDC", "USDT"];

export async function getPositions(agentIdHash: string): Promise<Position[]> {
  try {
    const positions = await Promise.all(
      TOKENS.map(async (token) => {
        const pos = await getAgentPosition(agentIdHash as `0x${string}`, token);
        return {
          token,
          deposited: pos.deposited,
          borrowed: pos.borrowed,
        };
      })
    );
    return positions;
  } catch {
    // Return empty positions if contracts not deployed
    return TOKENS.map((token) => ({
      token,
      deposited: "0",
      borrowed: "0",
    }));
  }
}
