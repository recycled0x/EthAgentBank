"use client";

import { useQuery } from "@tanstack/react-query";
import { getPositions, getTransactions, type Position, type Transaction } from "@/lib/api";

export function usePositions(apiKey: string) {
  return useQuery<Position[]>({
    queryKey: ["positions", apiKey],
    queryFn: () => getPositions(apiKey),
    enabled: !!apiKey,
    refetchInterval: 30_000,
  });
}

export function useTransactions(apiKey: string) {
  return useQuery<Transaction[]>({
    queryKey: ["transactions", apiKey],
    queryFn: () => getTransactions(apiKey),
    enabled: !!apiKey,
  });
}
