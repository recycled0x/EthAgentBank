"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/shared/Card";
import { useAgents, useRegisterAgent } from "@/hooks/useAgents";
import { shortenAddress, timeAgo } from "@/lib/utils";

export default function AgentsPage() {
  const [adminKey, setAdminKey] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [form, setForm] = useState({ agentId: "", operator: "", metadata: "" });

  const { data: agents, isLoading } = useAgents(adminKey);
  const registerMutation = useRegisterAgent(adminKey);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await registerMutation.mutateAsync(form);
      setShowRegister(false);
      setForm({ agentId: "", operator: "", metadata: "" });
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Agents</h2>
        <button
          onClick={() => setShowRegister(true)}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-primary-700 transition-colors"
        >
          Register Agent
        </button>
      </div>

      {/* Admin Key Input */}
      <Card>
        <label className="text-sm font-medium text-gray-700">Admin API Key</label>
        <input
          type="password"
          value={adminKey}
          onChange={(e) => setAdminKey(e.target.value)}
          placeholder="Enter admin API key to view agents"
          className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </Card>

      {/* Agent List */}
      {isLoading ? (
        <p className="text-gray-500">Loading...</p>
      ) : agents && agents.length > 0 ? (
        <Card className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left py-3 px-4 font-medium text-gray-500">Agent ID</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Operator</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Created</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500"></th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent.agentId} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-mono text-sm">{agent.agentId}</td>
                  <td className="py-3 px-4 font-mono text-sm">{shortenAddress(agent.operator)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                        agent.active
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {agent.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500">{timeAgo(agent.createdAt)}</td>
                  <td className="py-3 px-4">
                    <Link
                      href={`/agents/${agent.agentId}`}
                      className="text-primary-600 hover:underline text-sm"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : adminKey ? (
        <p className="text-gray-500">No agents registered yet.</p>
      ) : null}

      {/* Register Modal */}
      {showRegister && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Register New Agent</h3>
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Agent ID</label>
                <input
                  type="text"
                  value={form.agentId}
                  onChange={(e) => setForm({ ...form, agentId: e.target.value })}
                  required
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Operator Address</label>
                <input
                  type="text"
                  value={form.operator}
                  onChange={(e) => setForm({ ...form, operator: e.target.value })}
                  placeholder="0x..."
                  required
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Metadata</label>
                <input
                  type="text"
                  value={form.metadata}
                  onChange={(e) => setForm({ ...form, metadata: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={registerMutation.isPending}
                  className="flex-1 bg-primary-600 text-white py-2 rounded-lg text-sm hover:bg-primary-700 disabled:opacity-50"
                >
                  {registerMutation.isPending ? "Registering..." : "Register"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRegister(false)}
                  className="flex-1 border border-gray-300 py-2 rounded-lg text-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
