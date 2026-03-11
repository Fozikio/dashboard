// ============================================================================
// useVitals — TanStack Query hook for cognitive vitals
// ============================================================================

import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";

export function useVitals() {
  return useQuery({
    queryKey: ["vitals"],
    queryFn: cortex.vitals,
    refetchInterval: 10_000, // 10s poll
  });
}
