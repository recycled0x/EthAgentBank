"use client";

import { Card } from "@/components/shared/Card";
import { useRates } from "@/hooks/useRates";
import { formatPercent } from "@/lib/utils";

export default function RatesPage() {
  const { data: rates, isLoading } = useRates();
  const protocols = ["Aave V3", "Compound V3", "Morpho Blue", "Moonwell"];

  if (isLoading) return <p className="text-gray-500">Loading rates...</p>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Rate Comparison</h2>

      {/* Supply Rates */}
      <Card>
        <h3 className="text-lg font-semibold mb-4">Supply Rates (APY)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 font-medium text-gray-500">Token</th>
                {protocols.map((p) => (
                  <th key={p} className="text-right py-3 px-3 font-medium text-gray-500">
                    {p}
                  </th>
                ))}
                <th className="text-right py-3 px-3 font-medium text-gray-500">Best</th>
              </tr>
            </thead>
            <tbody>
              {rates?.map((tr) => (
                <tr key={tr.token} className="border-b border-gray-100">
                  <td className="py-4 px-3 font-semibold text-base">{tr.token}</td>
                  {protocols.map((proto) => {
                    const rate = tr.rates.find((r) => r.protocol === proto);
                    const val = rate ? parseFloat(rate.supplyRate) : 0;
                    const isBest = proto === tr.bestSupplyProtocol && val > 0;
                    return (
                      <td
                        key={proto}
                        className={`text-right py-4 px-3 ${
                          isBest ? "text-green-600 font-bold bg-green-50 rounded" : "text-gray-700"
                        }`}
                      >
                        {val > 0 ? formatPercent(val) : "-"}
                      </td>
                    );
                  })}
                  <td className="text-right py-4 px-3 font-semibold text-green-600">
                    {tr.bestSupplyProtocol}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Borrow Rates */}
      <Card>
        <h3 className="text-lg font-semibold mb-4">Borrow Rates (APR)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 font-medium text-gray-500">Token</th>
                {protocols.map((p) => (
                  <th key={p} className="text-right py-3 px-3 font-medium text-gray-500">
                    {p}
                  </th>
                ))}
                <th className="text-right py-3 px-3 font-medium text-gray-500">Best</th>
              </tr>
            </thead>
            <tbody>
              {rates?.map((tr) => (
                <tr key={tr.token} className="border-b border-gray-100">
                  <td className="py-4 px-3 font-semibold text-base">{tr.token}</td>
                  {protocols.map((proto) => {
                    const rate = tr.rates.find((r) => r.protocol === proto);
                    const val = rate ? parseFloat(rate.borrowRate) : 0;
                    const isBest = proto === tr.bestBorrowProtocol && val > 0;
                    return (
                      <td
                        key={proto}
                        className={`text-right py-4 px-3 ${
                          isBest ? "text-blue-600 font-bold bg-blue-50 rounded" : "text-gray-700"
                        }`}
                      >
                        {val > 0 ? formatPercent(val) : "-"}
                      </td>
                    );
                  })}
                  <td className="text-right py-4 px-3 font-semibold text-blue-600">
                    {tr.bestBorrowProtocol}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
