import { v4 as uuidv4 } from "uuid";
import { insertTransaction, updateTransaction, getTransactionsByAgent, getAllTransactions, type DbTransaction } from "./db.js";
import {
  vaultDeposit,
  vaultWithdraw,
  vaultBorrow,
  vaultRepay,
} from "./blockchain.js";
import type { TokenSymbol, Transaction } from "../types/index.js";

function toTransaction(row: DbTransaction): Transaction {
  return {
    id: row.id,
    agentId: row.agent_id,
    type: row.type as Transaction["type"],
    token: row.token as TokenSymbol,
    amount: row.amount,
    txHash: row.tx_hash || "",
    status: row.status as Transaction["status"],
    createdAt: row.created_at,
  };
}

async function executeVaultOperation(
  agentId: string,
  agentIdHash: string,
  type: "deposit" | "withdraw" | "borrow" | "repay",
  token: TokenSymbol,
  amount: string
): Promise<Transaction> {
  const txId = uuidv4();

  insertTransaction({
    id: txId,
    agent_id: agentId,
    type,
    token,
    amount,
    tx_hash: null,
    status: "pending",
    created_at: new Date().toISOString(),
  });

  let txHash: string;
  try {
    const hash = agentIdHash as `0x${string}`;

    switch (type) {
      case "deposit":
        txHash = await vaultDeposit(hash, token, amount);
        break;
      case "withdraw":
        txHash = await vaultWithdraw(hash, token, amount);
        break;
      case "borrow":
        txHash = await vaultBorrow(hash, token, amount);
        break;
      case "repay":
        txHash = await vaultRepay(hash, token, amount);
        break;
    }

    updateTransaction(txId, { tx_hash: txHash, status: "confirmed" });

    return {
      id: txId,
      agentId,
      type,
      token,
      amount,
      txHash,
      status: "confirmed",
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    updateTransaction(txId, { status: "failed" });
    throw err;
  }
}

export async function deposit(agentId: string, agentIdHash: string, token: TokenSymbol, amount: string) {
  return executeVaultOperation(agentId, agentIdHash, "deposit", token, amount);
}

export async function withdraw(agentId: string, agentIdHash: string, token: TokenSymbol, amount: string) {
  return executeVaultOperation(agentId, agentIdHash, "withdraw", token, amount);
}

export async function borrow(agentId: string, agentIdHash: string, token: TokenSymbol, amount: string) {
  return executeVaultOperation(agentId, agentIdHash, "borrow", token, amount);
}

export async function repay(agentId: string, agentIdHash: string, token: TokenSymbol, amount: string) {
  return executeVaultOperation(agentId, agentIdHash, "repay", token, amount);
}

export function getTransactions(agentId?: string): Transaction[] {
  const rows = agentId ? getTransactionsByAgent(agentId) : getAllTransactions();
  return rows.map(toTransaction);
}
