// ============================================================================
// OpsView — Ops Log with trace/log view modes
// ============================================================================

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";
import { useOps } from "@/hooks/use-ops";
import { OpsFilterBar } from "./OpsFilterBar";
import { OpsEntryCard } from "./OpsEntryCard";
import { SessionTrace } from "./SessionTrace";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { SystemBadge } from "@/components/ui/SystemBadge";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";
import type { OpsEntryType, OpsQuery, OpsStatus } from "@/types";

export function OpsView() {
  const opsFilter = useUIStore((s) => s.opsFilter);
  const setOpsFilter = useUIStore((s) => s.setOpsFilter);
  const viewMode = useUIStore((s) => s.opsViewMode);
  const setViewMode = useUIStore((s) => s.setOpsViewMode);

  const queryParams: OpsQuery = {
    ...(opsFilter.project ? { project: opsFilter.project } : {}),
    ...(opsFilter.type ? { type: opsFilter.type as OpsEntryType } : {}),
    ...(opsFilter.status ? { status: opsFilter.status as OpsStatus } : {}),
    limit: 100,
  };

  const { data, isPending, isError, error } = useOps(queryParams);
  const entries = data?.entries ?? [];

  // Quick stats from loaded entries
  const stats = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const today = entries.filter((e) => new Date(e.created_at).getTime() >= todayStart);
    return {
      total: data?.count ?? 0,
      today: today.length,
      active: entries.filter((e) => e.status === "active").length,
      blocked: entries.filter((e) => e.blocked).length,
      cron: entries.filter((e) => e.session_type === "cron").length,
      interactive: entries.filter((e) => e.session_type === "interactive").length,
    };
  }, [entries, data?.count]);

  return (
    <div className="flex flex-col h-full -m-6">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-border-subtle bg-surface-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-medium text-text-primary">Ops Log</h1>
            {!isPending && (
              <SystemBadge>{stats.total} entries</SystemBadge>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* View mode toggle */}
            <div className="flex items-center gap-0.5 bg-surface-2 rounded-[3px] p-0.5 border border-border-subtle">
              <button
                onClick={() => setViewMode("trace")}
                className={cn(
                  "text-xs font-mono px-2.5 py-1 rounded-[2px] transition-colors",
                  viewMode === "trace"
                    ? "bg-surface-0 text-text-primary shadow-sm"
                    : "text-text-tertiary hover:text-text-secondary"
                )}
              >
                Trace
              </button>
              <button
                onClick={() => setViewMode("log")}
                className={cn(
                  "text-xs font-mono px-2.5 py-1 rounded-[2px] transition-colors",
                  viewMode === "log"
                    ? "bg-surface-0 text-text-primary shadow-sm"
                    : "text-text-tertiary hover:text-text-secondary"
                )}
              >
                Log
              </button>
            </div>
            <SystemBadge variant="live" dot>Live</SystemBadge>
          </div>
        </div>
      </div>

      {/* Quick stats + activity heatmap */}
      {!isPending && entries.length > 0 && (
        <div className="px-6 py-3 border-b border-border-subtle bg-surface-1/50 space-y-3">
          <div className="flex items-center gap-4 font-mono text-xs text-text-tertiary">
            {stats.today > 0 && (
              <span><span className="text-text-secondary">{stats.today}</span> today</span>
            )}
            {stats.active > 0 && (
              <span><span className="text-success">{stats.active}</span> active</span>
            )}
            {stats.blocked > 0 && (
              <span><span className="text-danger">{stats.blocked}</span> blocked</span>
            )}
            <span className="text-border">|</span>
            <span><span className="text-text-secondary">{stats.interactive}</span> interactive</span>
            <span><span className="text-text-secondary">{stats.cron}</span> cron</span>
          </div>
          <ActivityHeatmap entries={entries} />
        </div>
      )}

      {/* Filter bar */}
      <OpsFilterBar
        entries={entries}
        project={opsFilter.project}
        type={opsFilter.type}
        status={opsFilter.status}
        onProjectChange={(project) => setOpsFilter({ project })}
        onTypeChange={(type) => setOpsFilter({ type })}
        onStatusChange={(status) => setOpsFilter({ status })}
      />

      {/* Content area */}
      <div className="flex-1 overflow-auto px-4 py-4 space-y-2">
        {isPending && (
          <div className="space-y-3 py-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="rounded-lg border border-border-subtle bg-surface-2 p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <Shimmer className="w-2 h-2 rounded-full" />
                  <Shimmer className="h-4 flex-1" style={{ maxWidth: `${90 - i * 10}%` }} />
                </div>
                <div className="flex gap-2 pl-5">
                  <Shimmer className="h-3 w-12" />
                  <Shimmer className="h-3 w-16" />
                  <Shimmer className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        )}

        {isError && (
          <EmptyState
            variant="error"
            heading="Failed to load ops log"
            description={(error as Error).message}
          />
        )}

        {!isPending && !isError && entries.length === 0 && (
          <EmptyState
            heading="No entries match the current filters"
            action={
              (opsFilter.project || opsFilter.type || opsFilter.status)
                ? {
                    label: "Clear filters",
                    onClick: () =>
                      setOpsFilter({
                        project: undefined,
                        type: undefined,
                        status: undefined,
                      }),
                  }
                : undefined
            }
          />
        )}

        {/* Trace mode: session-grouped timeline */}
        {!isPending && !isError && entries.length > 0 && viewMode === "trace" && (
          <SessionTrace entries={entries} />
        )}

        {/* Log mode: flat list (original) */}
        {!isPending && !isError && entries.length > 0 && viewMode === "log" &&
          entries.map((entry) => (
            <OpsEntryCard key={entry.id} entry={entry} />
          ))}
      </div>
    </div>
  );
}
