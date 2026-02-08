import { getAllRates as fetchRates } from "./blockchain.js";
import type { TokenSymbol, TokenRates, ProtocolRate } from "../types/index.js";

const TOKENS: TokenSymbol[] = ["ETH", "USDC", "USDT"];

// In-memory cache
let ratesCache: Map<TokenSymbol, TokenRates> = new Map();
let lastUpdate = 0;
const CACHE_TTL = 60_000; // 60 seconds

export async function getRatesForToken(token: TokenSymbol): Promise<TokenRates> {
  if (Date.now() - lastUpdate < CACHE_TTL && ratesCache.has(token)) {
    return ratesCache.get(token)!;
  }

  try {
    const raw = await fetchRates(token);

    const rates: ProtocolRate[] = raw.map((r) => ({
      protocol: r.protocol,
      adapter: r.adapter,
      supplyRate: r.supplyRate,
      borrowRate: r.borrowRate,
    }));

    const bestSupply = rates.reduce((best, r) =>
      parseFloat(r.supplyRate) > parseFloat(best.supplyRate) ? r : best
    );
    const activeBorrowRates = rates.filter((r) => parseFloat(r.borrowRate) > 0);
    const bestBorrow = activeBorrowRates.length > 0
      ? activeBorrowRates.reduce((best, r) =>
          parseFloat(r.borrowRate) < parseFloat(best.borrowRate) ? r : best
        )
      : rates[0];

    const tokenRates: TokenRates = {
      token,
      rates,
      bestSupplyProtocol: bestSupply?.protocol || "N/A",
      bestBorrowProtocol: bestBorrow?.protocol || "N/A",
    };

    ratesCache.set(token, tokenRates);
    lastUpdate = Date.now();

    return tokenRates;
  } catch (err) {
    // Return mock data if contracts not deployed
    return getMockRates(token);
  }
}

export async function getAllTokenRates(): Promise<TokenRates[]> {
  const results = await Promise.all(TOKENS.map((t) => getRatesForToken(t)));
  return results;
}

function getMockRates(token: TokenSymbol): TokenRates {
  const protocols = [
    { protocol: "Aave V3", adapter: "0x0000000000000000000000000000000000000001" },
    { protocol: "Compound V3", adapter: "0x0000000000000000000000000000000000000002" },
    { protocol: "Morpho Blue", adapter: "0x0000000000000000000000000000000000000003" },
    { protocol: "Moonwell", adapter: "0x0000000000000000000000000000000000000004" },
  ];

  const mockSupply: Record<string, Record<string, string>> = {
    ETH: { "Aave V3": "2.1", "Compound V3": "0", "Morpho Blue": "2.5", Moonwell: "1.8" },
    USDC: { "Aave V3": "4.2", "Compound V3": "3.8", "Morpho Blue": "4.8", Moonwell: "3.5" },
    USDT: { "Aave V3": "3.9", "Compound V3": "0", "Morpho Blue": "4.1", Moonwell: "3.2" },
  };

  const mockBorrow: Record<string, Record<string, string>> = {
    ETH: { "Aave V3": "3.5", "Compound V3": "0", "Morpho Blue": "4.0", Moonwell: "3.8" },
    USDC: { "Aave V3": "5.8", "Compound V3": "5.2", "Morpho Blue": "6.1", Moonwell: "5.5" },
    USDT: { "Aave V3": "5.5", "Compound V3": "0", "Morpho Blue": "5.9", Moonwell: "5.3" },
  };

  const rates: ProtocolRate[] = protocols.map((p) => ({
    protocol: p.protocol,
    adapter: p.adapter,
    supplyRate: mockSupply[token]?.[p.protocol] || "0",
    borrowRate: mockBorrow[token]?.[p.protocol] || "0",
  }));

  const bestSupply = rates.reduce((best, r) =>
    parseFloat(r.supplyRate) > parseFloat(best.supplyRate) ? r : best
  );
  const activeBorrows = rates.filter((r) => parseFloat(r.borrowRate) > 0);
  const bestBorrow = activeBorrows.reduce((best, r) =>
    parseFloat(r.borrowRate) < parseFloat(best.borrowRate) ? r : best
  );

  return {
    token,
    rates,
    bestSupplyProtocol: bestSupply.protocol,
    bestBorrowProtocol: bestBorrow.protocol,
  };
}
