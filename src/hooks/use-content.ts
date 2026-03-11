// ============================================================================
// useContent — TanStack Query hooks for content pipeline
// ============================================================================

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";
import type { ContentQuery, ContentPatch } from "@/types";

export function useContent(params?: ContentQuery) {
  return useQuery({
    queryKey: ["content", params],
    queryFn: () => cortex.content.list(params),
    refetchInterval: 30_000,
  });
}

export function useUpdateContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & ContentPatch) =>
      cortex.content.update(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["content"] }),
  });
}
