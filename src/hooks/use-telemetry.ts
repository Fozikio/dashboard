// ============================================================================
// Telemetry — TanStack Query hooks for sessions, costs, revenue
// ============================================================================

import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";

export function useSessions(limit = 50) {
  return useQuery({
    queryKey: ["sessions", limit],
    queryFn: () => cortex.sessions(limit),
    refetchInterval: 30_000,
  });
}

export function useCosts(days = 30) {
  return useQuery({
    queryKey: ["costs", days],
    queryFn: () => cortex.costs(days),
    refetchInterval: 60_000,
  });
}

export function useRevenue(limit = 50) {
  return useQuery({
    queryKey: ["revenue", limit],
    queryFn: () => cortex.revenue(limit),
    refetchInterval: 60_000,
  });
}
