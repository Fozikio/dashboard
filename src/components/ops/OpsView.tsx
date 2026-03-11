// ============================================================================
// OpsView — Ops Log main view
// ============================================================================

import { useUIStore } from "@/store/ui-store";
import { useOps } from "@/hooks/use-ops";
import { OpsFilterBar } from "./OpsFilterBar";
import { OpsEntryCard } from "./OpsEntryCard";
import { cn } from "@/lib/utils";
import type { OpsEntryType, OpsQuery, OpsStatus } from "@/types";

export function OpsView() {
  const opsFilter = useUIStore((s) => s.opsFilter);
  const setOpsFilter = useUIStore((s) => s.setOpsFilter);

  // Build query params — strip undefined/empty so cortex-client filters them
  const queryParams: OpsQuery = {
    ...(opsFilter.project ? { project: opsFilter.project } : {}),
    ...(opsFilter.type ? { type: opsFilter.type as OpsEntryType } : {}),
    ...(opsFilter.status ? { status: opsFilter.status as OpsStatus } : {}),
    limit: 100,
  };

  const { data, isPending, isError, error } = useOps(queryParams);

  const entries = data?.entries ?? [];

  function handleProjectChange(project: string | undefined) {
    setOpsFilter({ project });
  }

  function handleTypeChange(type: OpsEntryType | undefined) {
    setOpsFilter({ type });
  }

  function handleStatusChange(status: OpsStatus | undefined) {
    setOpsFilter({ status });
  }

  return (
    <div className="flex flex-col h-full -m-6">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-border bg-surface-1">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-medium text-text-primary">Ops Log</h1>
            <p className="text-xs text-text-tertiary mt-0.5">
              {isPending
                ? "Loading..."
                : `${data?.count ?? 0} entries`}
            </p>
          </div>

          {/* Live indicator */}
          <div className="flex items-center gap-1.5 text-xs text-text-tertiary">
            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            Live
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <OpsFilterBar
        entries={entries}
        project={opsFilter.project}
        type={opsFilter.type}
        status={opsFilter.status}
        onProjectChange={handleProjectChange}
        onTypeChange={handleTypeChange}
        onStatusChange={handleStatusChange}
      />

      {/* Content area */}
      <div className="flex-1 overflow-auto px-4 py-4 space-y-2">
        {isPending && (
          <div className="flex items-center justify-center h-32 text-text-tertiary text-sm">
            Loading ops entries...
          </div>
        )}

        {isError && (
          <div
            className={cn(
              "flex items-center gap-2 px-4 py-3 rounded-lg",
              "border border-danger bg-danger/10 text-danger text-sm"
            )}
          >
            <span>Error loading ops log:</span>
            <span className="text-text-secondary">{(error as Error).message}</span>
          </div>
        )}

        {!isPending && !isError && entries.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 gap-2 text-text-tertiary">
            <p className="text-sm">No entries match the current filters</p>
            {(opsFilter.project || opsFilter.type || opsFilter.status) && (
              <button
                onClick={() => setOpsFilter({ project: undefined, type: undefined, status: undefined })}
                className="text-xs text-accent hover:text-accent-hover underline underline-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!isPending &&
          entries.map((entry) => (
            <OpsEntryCard key={entry.id} entry={entry} />
          ))}
      </div>
    </div>
  );
}
