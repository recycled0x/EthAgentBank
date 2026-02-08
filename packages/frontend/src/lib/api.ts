const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success || !json.data) {
    throw new Error(json.error || "Request failed");
  }
  return json.data;
}

// ─── Types ─────────────────────────────────────────────────
export type TokenSymbol = "ETH" | "USDC" | "USDT";

export interface Agent {
  agentId: string;
  agentIdHash: string;
  operator: string;
  apiKey?: string;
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

// ─── API Functions ─────────────────────────────────────────

export function getRates(): Promise<TokenRates[]> {
  return request<TokenRates[]>("/rates");
}

export function getRatesForToken(token: TokenSymbol): Promise<TokenRates> {
  return request<TokenRates>(`/rates/${token}`);
}

export function getAgents(adminKey: string): Promise<Agent[]> {
  return request<Agent[]>("/agents", {
    headers: { "X-API-Key": adminKey },
  });
}

export function registerAgent(
  adminKey: string,
  params: { agentId: string; operator: string; metadata?: string }
): Promise<Agent> {
  return request<Agent>("/agents/register", {
    method: "POST",
    headers: { "X-API-Key": adminKey },
    body: JSON.stringify(params),
  });
}

export function getPositions(apiKey: string): Promise<Position[]> {
  return request<Position[]>("/positions", {
    headers: { "X-API-Key": apiKey },
  });
}

export function getTransactions(apiKey: string): Promise<Transaction[]> {
  return request<Transaction[]>("/positions/transactions", {
    headers: { "X-API-Key": apiKey },
  });
}

export function vaultOperation(
  apiKey: string,
  operation: "deposit" | "withdraw" | "borrow" | "repay",
  params: { token: TokenSymbol; amount: string }
): Promise<Transaction> {
  return request<Transaction>(`/vault/${operation}`, {
    method: "POST",
    headers: { "X-API-Key": apiKey },
    body: JSON.stringify(params),
  });
}
