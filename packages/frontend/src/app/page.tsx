"use client";

import { StatCard, Card } from "@/components/shared/Card";
import { useRates } from "@/hooks/useRates";
import { formatPercent } from "@/lib/utils";

export default function DashboardPage() {
  const { data: rates, isLoading } = useRates();

  const bestSupplyRate = rates
    ? Math.max(
        ...rates.flatMap((t) => t.rates.map((r) => parseFloat(r.supplyRate)))
      )
    : 0;

  const protocols = ["Aave V3", "Compound V3", "Morpho Blue", "Moonwell"];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Overview</h2>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Value Locked" value="$0.00" subtitle="Across all agents" />
        <StatCard title="Active Agents" value="0" subtitle="Registered" />
        <StatCard
          title="Best Supply APY"
          value={isLoading ? "..." : formatPercent(bestSupplyRate)}
          subtitle="Across all protocols"
        />
        <StatCard title="Total Interest Earned" value="$0.00" subtitle="All time" />
      </div>

      {/* Protocol Overview */}
      <Card>
        <h3 className="text-lg font-semibold mb-4">Protocol Rates</h3>
        {isLoading ? (
          <p className="text-gray-500">Loading rates...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-2 font-medium text-gray-500">Token</th>
                  {protocols.map((p) => (
                    <th key={p} className="text-right py-3 px-2 font-medium text-gray-500">
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rates?.map((tokenRate) => (
                  <tr key={tokenRate.token} className="border-b border-gray-100">
                    <td className="py-3 px-2 font-medium">{tokenRate.token}</td>
                    {protocols.map((proto) => {
                      const rate = tokenRate.rates.find((r) => r.protocol === proto);
                      const supplyRate = rate ? parseFloat(rate.supplyRate) : 0;
                      const isBest = rate?.protocol === tokenRate.bestSupplyProtocol && supplyRate > 0;
                      return (
                        <td
                          key={proto}
                          className={`text-right py-3 px-2 ${
                            isBest ? "text-green-600 font-semibold" : "text-gray-700"
                          }`}
                        >
                          {supplyRate > 0 ? formatPercent(supplyRate) : "-"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
