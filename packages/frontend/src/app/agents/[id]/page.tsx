"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Card, StatCard } from "@/components/shared/Card";
import { usePositions, useTransactions } from "@/hooks/usePositions";
import { formatNumber, timeAgo } from "@/lib/utils";
import { vaultOperation, type TokenSymbol } from "@/lib/api";

export default function AgentDetailPage() {
  const params = useParams();
  const agentId = params.id as string;
  const [apiKey, setApiKey] = useState("");
  const [opForm, setOpForm] = useState<{
    type: "deposit" | "withdraw" | "borrow" | "repay";
    token: TokenSymbol;
    amount: string;
  }>({ type: "deposit", token: "USDC", amount: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: positions } = usePositions(apiKey);
  const { data: transactions, refetch: refetchTx } = useTransactions(apiKey);

  const handleOperation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey) return alert("Enter API key first");
    setIsSubmitting(true);
    try {
      await vaultOperation(apiKey, opForm.type, {
        token: opForm.token,
        amount: opForm.amount,
      });
      setOpForm({ ...opForm, amount: "" });
      refetchTx();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Agent: {agentId}</h2>

      {/* API Key */}
      <Card>
        <label className="text-sm font-medium text-gray-700">Agent API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Enter agent API key"
          className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
        />
      </Card>

      {/* Positions */}
      {positions && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {positions.map((pos) => (
            <Card key={pos.token}>
              <p className="text-lg font-semibold">{pos.token}</p>
              <div className="mt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Deposited</span>
                  <span className="font-medium">{formatNumber(pos.deposited)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Borrowed</span>
                  <span className="font-medium text-orange-600">{formatNumber(pos.borrowed)}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Vault Operations */}
      <Card>
        <h3 className="text-lg font-semibold mb-4">Vault Operations</h3>
        <form onSubmit={handleOperation} className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-sm text-gray-500">Operation</label>
            <select
              value={opForm.type}
              onChange={(e) => setOpForm({ ...opForm, type: e.target.value as typeof opForm.type })}
              className="mt-1 block px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="deposit">Deposit</option>
              <option value="withdraw">Withdraw</option>
              <option value="borrow">Borrow</option>
              <option value="repay">Repay</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-500">Token</label>
            <select
              value={opForm.token}
              onChange={(e) => setOpForm({ ...opForm, token: e.target.value as TokenSymbol })}
              className="mt-1 block px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="ETH">ETH</option>
              <option value="USDC">USDC</option>
              <option value="USDT">USDT</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-500">Amount</label>
            <input
              type="text"
              value={opForm.amount}
              onChange={(e) => setOpForm({ ...opForm, amount: e.target.value })}
              placeholder="0.00"
              required
              className="mt-1 block px-3 py-2 border border-gray-300 rounded-lg text-sm w-32"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting || !apiKey}
            className="bg-primary-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-primary-700 disabled:opacity-50"
          >
            {isSubmitting ? "Processing..." : "Submit"}
          </button>
        </form>
      </Card>

      {/* Transaction History */}
      {transactions && transactions.length > 0 && (
        <Card className="p-0">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold">Transaction History</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Token</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Amount</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Time</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id} className="border-b border-gray-100">
                  <td className="py-3 px-4 capitalize">{tx.type}</td>
                  <td className="py-3 px-4">{tx.token}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatNumber(tx.amount)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                        tx.status === "confirmed"
                          ? "bg-green-100 text-green-700"
                          : tx.status === "failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500">{timeAgo(tx.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
