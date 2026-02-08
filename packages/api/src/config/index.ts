import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.API_PORT || "3001", 10),
  host: process.env.API_HOST || "localhost",
  adminApiKey: process.env.ADMIN_API_KEY || "dev-admin-key",
  rpcUrl: process.env.BASE_RPC_URL || "https://mainnet.base.org",
  hotWalletKey: process.env.HOT_WALLET_PRIVATE_KEY as `0x${string}` | undefined,
  contracts: {
    agentVault: process.env.AGENT_VAULT_ADDRESS as `0x${string}` | undefined,
    agentRegistry: process.env.AGENT_REGISTRY_ADDRESS as `0x${string}` | undefined,
    yieldRouter: process.env.YIELD_ROUTER_ADDRESS as `0x${string}` | undefined,
  },
} as const;

export const TOKEN_ADDRESSES: Record<string, `0x${string}`> = {
  ETH: "0x4200000000000000000000000000000000000006", // WETH
  USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  USDT: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2",
};

// ABI fragments used by the API
export const VAULT_ABI = [
  {
    name: "deposit",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "depositETH",
    type: "function",
    stateMutability: "payable",
    inputs: [{ name: "agentId", type: "bytes32" }],
    outputs: [],
  },
  {
    name: "withdraw",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "borrow",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "repay",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "getAgentPosition",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "token", type: "address" },
    ],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "deposited", type: "uint256" },
          { name: "borrowed", type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "getTotalDeposits",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "token", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getTotalBorrows",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "token", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getIdleBalance",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "token", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getAdapters",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address[]" }],
  },
] as const;

export const REGISTRY_ABI = [
  {
    name: "registerAgent",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "operator", type: "address" },
      { name: "metadata", type: "string" },
    ],
    outputs: [],
  },
  {
    name: "getAgent",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "agentId", type: "bytes32" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "owner", type: "address" },
          { name: "operator", type: "address" },
          { name: "active", type: "bool" },
          { name: "metadata", type: "string" },
          { name: "registeredAt", type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "isActive",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "agentId", type: "bytes32" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "getAgentCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getAgentIdAt",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "index", type: "uint256" }],
    outputs: [{ name: "", type: "bytes32" }],
  },
] as const;

export const YIELD_ROUTER_ABI = [
  {
    name: "getAllRates",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "token", type: "address" },
      { name: "adapters", type: "address[]" },
    ],
    outputs: [
      {
        name: "",
        type: "tuple[]",
        components: [
          { name: "adapter", type: "address" },
          { name: "protocolName", type: "string" },
          { name: "supplyRate", type: "uint256" },
          { name: "borrowRate", type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "getBestSupplyAdapter",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "token", type: "address" },
      { name: "adapters", type: "address[]" },
    ],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "getBestBorrowAdapter",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "token", type: "address" },
      { name: "adapters", type: "address[]" },
    ],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

export const ERC20_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;
