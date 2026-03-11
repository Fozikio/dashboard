// ============================================================================
// Threads — TanStack Query hooks
// ============================================================================

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";
import type { ThreadQuery, ThreadInput, ThreadPatch } from "@/types";

export function useThreads(params?: ThreadQuery) {
  return useQuery({
    queryKey: ["threads", params],
    queryFn: () => cortex.threads.list(params),
    refetchInterval: 15_000,
  });
}

export function useThread(id: string) {
  return useQuery({
    queryKey: ["thread", id],
    queryFn: () => cortex.threads.get(id),
    enabled: !!id,
  });
}

export function useCreateThread() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ThreadInput) => cortex.threads.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["threads"] }),
  });
}

export function useUpdateThread() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & ThreadPatch) =>
      cortex.threads.update(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["threads"] }),
  });
}

export function useResolveThread() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: string }) =>
      cortex.threads.resolve(id, resolution),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["threads"] }),
  });
}
