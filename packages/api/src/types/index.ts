import { z } from "zod";

// ─── Token Types ───────────────────────────────────────────
export const TokenSymbol = z.enum(["ETH", "USDC", "USDT"]);
export type TokenSymbol = z.infer<typeof TokenSymbol>;

// ─── Agent Types ───────────────────────────────────────────
export const RegisterAgentSchema = z.object({
  agentId: z.string().min(1),
  operator: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  metadata: z.string().optional().default(""),
});
export type RegisterAgentInput = z.infer<typeof RegisterAgentSchema>;

export interface Agent {
  agentId: string;
  agentIdHash: string;
  operator: string;
  apiKey: string;
  metadata: string;
  createdAt: string;
  active: boolean;
}

// ─── Vault Operation Types ─────────────────────────────────
export const VaultOperationSchema = z.object({
  token: TokenSymbol,
  amount: z.string().regex(/^\d+(\.\d+)?$/),
});
export type VaultOperationInput = z.infer<typeof VaultOperationSchema>;

// ─── Position Types ────────────────────────────────────────
export interface Position {
  token: TokenSymbol;
  deposited: string;
  borrowed: string;
}

// ─── Rate Types ────────────────────────────────────────────
export interface ProtocolRate {
  protocol: string;
  adapter: string;
  supplyRate: string;
  borrowRate: string;
}

export interface TokenRates {
  token: TokenSymbol;
  rates: ProtocolRate[];
  bestSupplyProtocol: string;
  bestBorrowProtocol: string;
}

// ─── Transaction Types ─────────────────────────────────────
export interface Transaction {
  id: string;
  agentId: string;
  type: "deposit" | "withdraw" | "borrow" | "repay";
  token: TokenSymbol;
  amount: string;
  txHash: string;
  status: "pending" | "confirmed" | "failed";
  createdAt: string;
}

// ─── API Response Types ────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
