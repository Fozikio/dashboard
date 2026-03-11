// ============================================================================
// useHome / useCoherence — TanStack Query hooks for the Home overview
// ============================================================================

import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";

export function useHome() {
  return useQuery({
    queryKey: ["home"],
    queryFn: cortex.home,
    refetchInterval: 15_000,
  });
}

export function useCoherence() {
  return useQuery({
    queryKey: ["coherence"],
    queryFn: cortex.coherence,
    refetchInterval: 30_000,
  });
}
