"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: "~" },
  { href: "/agents", label: "Agents", icon: ">" },
  { href: "/rates", label: "Rates", icon: "%" },
  { href: "/transactions", label: "Transactions", icon: "#" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col">
      <div className="p-6">
        <h2 className="text-xl font-bold">EthAgentBank</h2>
        <p className="text-gray-400 text-sm mt-1">DeFi for AI Agents</p>
      </div>
      <nav className="flex-1 px-3">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-sm transition-colors",
              pathname === item.href
                ? "bg-primary-600 text-white"
                : "text-gray-300 hover:bg-gray-800 hover:text-white"
            )}
          >
            <span className="w-5 text-center font-mono">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-800">
        <p className="text-xs text-gray-500">Base Network</p>
      </div>
    </aside>
  );
}
