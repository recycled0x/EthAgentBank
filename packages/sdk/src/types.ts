export type TokenSymbol = "ETH" | "USDC" | "USDT";

export interface Agent {
  agentId: string;
  agentIdHash: string;
  operator: string;
  apiKey: string;
  metadata: string;
  createdAt: string;
  active: boolean;
}

export interface Position {
  token: TokenSymbol;
  deposited: string;
  borrowed: string;
}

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

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface VaultOperationParams {
  token: TokenSymbol;
  amount: string;
}

export interface RegisterAgentParams {
  agentId: string;
  operator: string;
  metadata?: string;
}

export interface EthAgentBankConfig {
  baseUrl: string;
  apiKey: string;
}
