// ============================================================================
// Ops Log — TanStack Query hooks
// ============================================================================

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";
import type { OpsQuery, OpsInput, OpsStatus } from "@/types";

export function useOps(params?: OpsQuery) {
  return useQuery({
    queryKey: ["ops", params],
    queryFn: () => cortex.ops.list(params),
    refetchInterval: 15_000,
  });
}

export function useOpsAppend() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entry: OpsInput) => cortex.ops.append(entry),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ops"] }),
  });
}

export function useOpsUpdate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      status?: OpsStatus;
      next?: string;
      blocked?: string;
    }) => cortex.ops.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ops"] }),
  });
}
