import fs from "fs";
import path from "path";

export interface DbAgent {
  agent_id: string;
  agent_id_hash: string;
  operator: string;
  api_key: string;
  metadata: string;
  active: number;
  created_at: string;
}

export interface DbTransaction {
  id: string;
  agent_id: string;
  type: string;
  token: string;
  amount: string;
  tx_hash: string | null;
  status: string;
  created_at: string;
}

interface DbData {
  agents: DbAgent[];
  transactions: DbTransaction[];
}

let data: DbData = { agents: [], transactions: [] };
let dbPath: string;

export function initDb(filePath?: string) {
  dbPath = filePath || path.join(process.cwd(), "data", "db.json");
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (fs.existsSync(dbPath)) {
    data = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
  } else {
    data = { agents: [], transactions: [] };
    save();
  }
}

function save() {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Agent operations
export function findAgentByApiKey(apiKey: string): DbAgent | undefined {
  return data.agents.find((a) => a.api_key === apiKey && a.active === 1);
}

export function findAgentById(agentId: string): DbAgent | undefined {
  return data.agents.find((a) => a.agent_id === agentId);
}

export function insertAgent(agent: DbAgent) {
  data.agents.push(agent);
  save();
}

export function getAllAgents(): DbAgent[] {
  return [...data.agents].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

// Transaction operations
export function insertTransaction(tx: DbTransaction) {
  data.transactions.push(tx);
  save();
}

export function updateTransaction(id: string, updates: Partial<DbTransaction>) {
  const idx = data.transactions.findIndex((t) => t.id === id);
  if (idx >= 0) {
    data.transactions[idx] = { ...data.transactions[idx], ...updates };
    save();
  }
}

export function getTransactionsByAgent(agentId: string): DbTransaction[] {
  return data.transactions
    .filter((t) => t.agent_id === agentId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function getAllTransactions(): DbTransaction[] {
  return [...data.transactions].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function closeDb() {
  save();
}
