// ============================================================================
// useBoard — TanStack Query hook for GitHub Projects board
// ============================================================================

import { useQuery } from "@tanstack/react-query";
import { fetchBoardItems } from "@/lib/github-client";

export function useBoard() {
  return useQuery({
    queryKey: ["board"],
    queryFn: fetchBoardItems,
    refetchInterval: 60_000, // 60s poll
  });
}
