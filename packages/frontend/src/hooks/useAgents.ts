"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAgents, registerAgent, type Agent } from "@/lib/api";

export function useAgents(adminKey: string) {
  return useQuery<Agent[]>({
    queryKey: ["agents", adminKey],
    queryFn: () => getAgents(adminKey),
    enabled: !!adminKey,
  });
}

export function useRegisterAgent(adminKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { agentId: string; operator: string; metadata?: string }) =>
      registerAgent(adminKey, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
    },
  });
}
