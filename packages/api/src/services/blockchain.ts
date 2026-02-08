import {
  createPublicClient,
  createWalletClient,
  http,
  keccak256,
  toHex,
  parseUnits,
  formatUnits,
} from "viem";
import { base } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import {
  config,
  TOKEN_ADDRESSES,
  VAULT_ABI,
  REGISTRY_ABI,
  YIELD_ROUTER_ABI,
  ERC20_ABI,
} from "../config/index.js";
import type { TokenSymbol } from "../types/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let publicClient: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let walletClient: any = null;

export function getPublicClient() {
  if (!publicClient) {
    publicClient = createPublicClient({
      chain: base,
      transport: http(config.rpcUrl),
    });
  }
  return publicClient;
}

export function getWalletClient() {
  if (!walletClient) {
    if (!config.hotWalletKey) {
      throw new Error("HOT_WALLET_PRIVATE_KEY not configured");
    }
    const account = privateKeyToAccount(config.hotWalletKey);
    walletClient = createWalletClient({
      account,
      chain: base,
      transport: http(config.rpcUrl),
    });
  }
  return walletClient;
}

export function hashAgentId(agentId: string): `0x${string}` {
  return keccak256(toHex(agentId));
}

export function getTokenAddress(token: TokenSymbol): `0x${string}` {
  return TOKEN_ADDRESSES[token];
}

export function getTokenDecimals(token: TokenSymbol): number {
  return token === "USDC" || token === "USDT" ? 6 : 18;
}

export function parseTokenAmount(token: TokenSymbol, amount: string): bigint {
  return parseUnits(amount, getTokenDecimals(token));
}

export function formatTokenAmount(token: TokenSymbol, amount: bigint): string {
  return formatUnits(amount, getTokenDecimals(token));
}

// ─── Contract Read Helpers ─────────────────────────────────

export async function getAgentPosition(agentIdHash: `0x${string}`, token: TokenSymbol) {
  const client = getPublicClient();
  if (!config.contracts.agentVault) throw new Error("Vault address not configured");

  const result = await client.readContract({
    address: config.contracts.agentVault,
    abi: VAULT_ABI,
    functionName: "getAgentPosition",
    args: [agentIdHash, getTokenAddress(token)],
  }) as { deposited: bigint; borrowed: bigint };

  return {
    deposited: formatTokenAmount(token, result.deposited),
    borrowed: formatTokenAmount(token, result.borrowed),
  };
}

export async function getTotalDeposits(token: TokenSymbol): Promise<string> {
  const client = getPublicClient();
  if (!config.contracts.agentVault) throw new Error("Vault address not configured");

  const result = await client.readContract({
    address: config.contracts.agentVault,
    abi: VAULT_ABI,
    functionName: "getTotalDeposits",
    args: [getTokenAddress(token)],
  }) as bigint;

  return formatTokenAmount(token, result);
}

export async function getAdapters(): Promise<readonly `0x${string}`[]> {
  const client = getPublicClient();
  if (!config.contracts.agentVault) throw new Error("Vault address not configured");

  return await client.readContract({
    address: config.contracts.agentVault,
    abi: VAULT_ABI,
    functionName: "getAdapters",
  }) as readonly `0x${string}`[];
}

export async function getAllRates(token: TokenSymbol) {
  const client = getPublicClient();
  if (!config.contracts.yieldRouter) throw new Error("YieldRouter address not configured");

  const adapters = await getAdapters();

  const result = await client.readContract({
    address: config.contracts.yieldRouter,
    abi: YIELD_ROUTER_ABI,
    functionName: "getAllRates",
    args: [getTokenAddress(token), [...adapters]],
  }) as Array<{
    adapter: `0x${string}`;
    protocolName: string;
    supplyRate: bigint;
    borrowRate: bigint;
  }>;

  return result.map((r) => ({
    adapter: r.adapter,
    protocol: r.protocolName,
    supplyRate: formatUnits(r.supplyRate, 16),
    borrowRate: formatUnits(r.borrowRate, 16),
  }));
}

// ─── Contract Write Helpers ────────────────────────────────

export async function registerAgentOnChain(
  agentIdHash: `0x${string}`,
  operator: `0x${string}`,
  metadata: string
): Promise<`0x${string}`> {
  const wallet = getWalletClient();
  if (!config.contracts.agentRegistry) throw new Error("Registry address not configured");

  const hash = await wallet.writeContract({
    address: config.contracts.agentRegistry,
    abi: REGISTRY_ABI,
    functionName: "registerAgent",
    args: [agentIdHash, operator, metadata],
    chain: base,
  });

  return hash;
}

export async function approveToken(
  token: `0x${string}`,
  spender: `0x${string}`,
  amount: bigint
): Promise<`0x${string}`> {
  const wallet = getWalletClient();
  return wallet.writeContract({
    address: token,
    abi: ERC20_ABI,
    functionName: "approve",
    args: [spender, amount],
    chain: base,
  });
}

export async function vaultDeposit(
  agentIdHash: `0x${string}`,
  token: TokenSymbol,
  amount: string
): Promise<`0x${string}`> {
  const wallet = getWalletClient();
  if (!config.contracts.agentVault) throw new Error("Vault address not configured");

  const parsedAmount = parseTokenAmount(token, amount);
  const tokenAddress = getTokenAddress(token);

  await approveToken(tokenAddress, config.contracts.agentVault, parsedAmount);

  return wallet.writeContract({
    address: config.contracts.agentVault,
    abi: VAULT_ABI,
    functionName: "deposit",
    args: [agentIdHash, tokenAddress, parsedAmount],
    chain: base,
  });
}

export async function vaultWithdraw(
  agentIdHash: `0x${string}`,
  token: TokenSymbol,
  amount: string
): Promise<`0x${string}`> {
  const wallet = getWalletClient();
  if (!config.contracts.agentVault) throw new Error("Vault address not configured");

  return wallet.writeContract({
    address: config.contracts.agentVault,
    abi: VAULT_ABI,
    functionName: "withdraw",
    args: [agentIdHash, getTokenAddress(token), parseTokenAmount(token, amount)],
    chain: base,
  });
}

export async function vaultBorrow(
  agentIdHash: `0x${string}`,
  token: TokenSymbol,
  amount: string
): Promise<`0x${string}`> {
  const wallet = getWalletClient();
  if (!config.contracts.agentVault) throw new Error("Vault address not configured");

  return wallet.writeContract({
    address: config.contracts.agentVault,
    abi: VAULT_ABI,
    functionName: "borrow",
    args: [agentIdHash, getTokenAddress(token), parseTokenAmount(token, amount)],
    chain: base,
  });
}

export async function vaultRepay(
  agentIdHash: `0x${string}`,
  token: TokenSymbol,
  amount: string
): Promise<`0x${string}`> {
  const wallet = getWalletClient();
  if (!config.contracts.agentVault) throw new Error("Vault address not configured");

  const parsedAmount = parseTokenAmount(token, amount);
  const tokenAddress = getTokenAddress(token);

  await approveToken(tokenAddress, config.contracts.agentVault, parsedAmount);

  return wallet.writeContract({
    address: config.contracts.agentVault,
    abi: VAULT_ABI,
    functionName: "repay",
    args: [agentIdHash, tokenAddress, parsedAmount],
    chain: base,
  });
}
