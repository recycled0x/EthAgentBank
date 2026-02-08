"use client";

import { useState } from "react";
import { Card } from "@/components/shared/Card";
import { useTransactions } from "@/hooks/usePositions";
import { formatNumber, timeAgo, shortenAddress } from "@/lib/utils";

export default function TransactionsPage() {
  const [apiKey, setApiKey] = useState("");
  const { data: transactions, isLoading } = useTransactions(apiKey);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Transactions</h2>

      <Card>
        <label className="text-sm font-medium text-gray-700">Agent API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Enter agent API key to view transactions"
          className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
        />
      </Card>

      {isLoading && apiKey ? (
        <p className="text-gray-500">Loading...</p>
      ) : transactions && transactions.length > 0 ? (
        <Card className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left py-3 px-4 font-medium text-gray-500">ID</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Token</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Amount</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Tx Hash</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Time</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-mono text-xs text-gray-500">
                    {tx.id.slice(0, 8)}...
                  </td>
                  <td className="py-3 px-4 capitalize">{tx.type}</td>
                  <td className="py-3 px-4 font-medium">{tx.token}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatNumber(tx.amount)}</td>
                  <td className="py-3 px-4 font-mono text-xs">
                    {tx.txHash ? shortenAddress(tx.txHash, 6) : "-"}
                  </td>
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
                  <td className="py-3 px-4 text-gray-500 text-sm">{timeAgo(tx.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : apiKey ? (
        <p className="text-gray-500">No transactions found.</p>
      ) : null}
    </div>
  );
}
