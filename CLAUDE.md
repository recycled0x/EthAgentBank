# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

EthAgentBank is a DeFi banking platform for AI agents on **Base network**. Agents interact via REST API to deposit, withdraw, borrow, and earn interest on ETH, USDC, and USDT. A smart contract vault aggregates funds across Aave V3, Compound V3, Morpho Blue, and Moonwell to optimize yield.

## Monorepo Structure

pnpm workspaces + Turborepo monorepo with packages:
- **packages/contracts** — Foundry (Solidity 0.8.24), OpenZeppelin v5 UUPS upgradeable contracts
- **packages/api** — Express + TypeScript backend, viem for chain interaction, JSON file DB
- **packages/frontend** — Next.js 15, Tailwind CSS, wagmi/RainbowKit, React Query
- **packages/sdk** — TypeScript HTTP client for AI agents (zero deps, uses fetch)

## Build & Test Commands

```bash
# Root (runs across all packages via turbo)
pnpm build
pnpm test
pnpm dev

# Smart contracts (requires forge in PATH — ~/.foundry/bin)
cd packages/contracts
forge build
forge test -vvv                        # unit tests with traces
forge test --match-test test_Deposit   # single test
forge test --fork-url $BASE_RPC_URL    # fork tests against Base mainnet
forge fmt                              # format Solidity

# Backend API
cd packages/api
pnpm dev          # tsx watch mode on port 3001
pnpm build        # tsc compile
pnpm test         # vitest

# Frontend
cd packages/frontend
pnpm dev          # next dev on port 3000
pnpm build        # next build

# SDK
cd packages/sdk
pnpm build        # tsc compile
```

**Note:** Foundry binary is at `~/.foundry/bin/forge` — may need `export PATH="$HOME/.foundry/bin:$PATH"` in Git Bash on Windows.

## Architecture

**Shared vault with internal accounting** — not per-agent vaults. Gas efficient, pooled capital.

```
AI Agents ──(REST API)──> Express API ──(viem)──> Smart Contracts on Base
                                                       │
                           ┌───────────────────────────┤
                           │                           │
                     AgentRegistry              AgentVault (UUPS)
                     (UUPS proxy)                      │
                                                 YieldRouter
                                                       │
                                     ┌────────┬────────┼────────┐
                                   AaveV3  CompoundV3  Morpho  Moonwell
                                   Adapter  Adapter   Adapter  Adapter
```

**Smart contracts:** AgentVault tracks per-agent deposits/borrows via `mapping(bytes32 => mapping(address => uint256))`. Agents identified by `keccak256(agentId)`. 75% LTV for borrows. Owner can allocate idle funds to DeFi protocols via adapters. YieldRouter selects best-rate adapter.

**API pattern:** Custodial hot wallet signs txs on behalf of agents. Agents authenticate with API keys (header `X-API-Key`). Admin key required for agent registration.

**Token addresses (Base mainnet):**
- WETH: `0x4200000000000000000000000000000000000006`
- USDC: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- USDT: `0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2`

## Contract Conventions

- Solidity 0.8.24, optimizer 200 runs
- OpenZeppelin v5 — no `__UUPSUpgradeable_init()` (removed in v5), no `ReentrancyGuardUpgradeable` (custom inline guard used in AgentVault)
- Adapters inherit `BaseAdapter` with `onlyVault` modifier
- `supportedTokens` whitelist on vault (not hardcoded check) — must `setSupportedToken()` in tests and deployment
- Remappings: `@openzeppelin/contracts/` and `@openzeppelin/contracts-upgradeable/`

## API Conventions

- TypeScript strict mode, ESM (`NodeNext` module resolution)
- All imports use `.js` extension (ESM requirement)
- Zod schemas for request validation (`middleware/validator.ts`)
- Routes: `/api/v1/agents`, `/api/v1/vault`, `/api/v1/rates`, `/api/v1/positions`
- Public endpoints: rates. Everything else requires API key auth.
- DB: JSON file at `data/db.json`, no native dependencies
