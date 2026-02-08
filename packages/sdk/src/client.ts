import type {
  EthAgentBankConfig,
  ApiResponse,
  Agent,
  Position,
  TokenRates,
  Transaction,
  VaultOperationParams,
  RegisterAgentParams,
  TokenSymbol,
} from "./types.js";

export class EthAgentBankClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(config: EthAgentBankConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.apiKey = config.apiKey;
  }

  // ─── Agent Operations ────────────────────────────────────

  async registerAgent(params: RegisterAgentParams): Promise<Agent> {
    const res = await this.post<Agent>("/agents/register", params);
    return res;
  }

  async getAgent(agentId: string): Promise<Agent> {
    return this.get<Agent>(`/agents/${agentId}`);
  }

  async listAgents(): Promise<Agent[]> {
    return this.get<Agent[]>("/agents");
  }

  // ─── Vault Operations ────────────────────────────────────

  async deposit(params: VaultOperationParams): Promise<Transaction> {
    return this.post<Transaction>("/vault/deposit", params);
  }

  async withdraw(params: VaultOperationParams): Promise<Transaction> {
    return this.post<Transaction>("/vault/withdraw", params);
  }

  async borrow(params: VaultOperationParams): Promise<Transaction> {
    return this.post<Transaction>("/vault/borrow", params);
  }

  async repay(params: VaultOperationParams): Promise<Transaction> {
    return this.post<Transaction>("/vault/repay", params);
  }

  // ─── Positions & Rates ───────────────────────────────────

  async getPositions(): Promise<Position[]> {
    return this.get<Position[]>("/positions");
  }

  async getRates(): Promise<TokenRates[]> {
    return this.get<TokenRates[]>("/rates");
  }

  async getRatesForToken(token: TokenSymbol): Promise<TokenRates> {
    return this.get<TokenRates>(`/rates/${token}`);
  }

  async getTransactions(): Promise<Transaction[]> {
    return this.get<Transaction[]>("/transactions");
  }

  // ─── HTTP Helpers ────────────────────────────────────────

  private async get<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "GET",
      headers: this.headers(),
    });
    return this.handleResponse<T>(res);
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { ...this.headers(), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return this.handleResponse<T>(res);
  }

  private headers(): Record<string, string> {
    return { "X-API-Key": this.apiKey };
  }

  private async handleResponse<T>(res: Response): Promise<T> {
    const json = (await res.json()) as ApiResponse<T>;
    if (!json.success || !json.data) {
      throw new Error(json.error || `Request failed with status ${res.status}`);
    }
    return json.data;
  }
}
