"use client";

import { useQuery } from "@tanstack/react-query";
import { getRates, getRatesForToken, type TokenSymbol, type TokenRates } from "@/lib/api";

export function useRates() {
  return useQuery<TokenRates[]>({
    queryKey: ["rates"],
    queryFn: getRates,
    refetchInterval: 60_000,
  });
}

export function useTokenRates(token: TokenSymbol) {
  return useQuery<TokenRates>({
    queryKey: ["rates", token],
    queryFn: () => getRatesForToken(token),
    refetchInterval: 60_000,
  });
}
