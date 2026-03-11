// ============================================================================
// use-memories — React Query hook for memories explore
// ============================================================================

import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";

export function useMemories(conceptId: string | null) {
  return useQuery({
    queryKey: ["memories", conceptId],
    queryFn: () => cortex.memories.list({ concept_id: conceptId! }),
    enabled: !!conceptId,
    staleTime: 30_000,
  });
}
