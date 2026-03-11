// ============================================================================
// AgentsView — Agent session telemetry, performance, and status
// ============================================================================

import { useMemo, useState } from "react";
import { cn, timeAgo } from "@/lib/utils";
import { useSessions } from "@/hooks/use-telemetry";
import {
  SystemCard,
  SystemCardHeader,
  SystemCardBody,
} from "@/components/ui/SystemCard";
import { SystemBadge } from "@/components/ui/SystemBadge";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";
import type { AgentSession } from "@/types";

// ---- Helpers ----

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const secs = Math.round(ms / 1000);
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const remainSecs = secs % 60;
  return `${mins}m ${remainSecs}s`;
}

function parseTs(ts: unknown): number {
  if (typeof ts === "string") return new Date(ts).getTime();
  if (ts && typeof ts === "object" && "_seconds" in ts) {
    return (ts as { _seconds: number })._seconds * 1000;
  }
  return Date.now();
}

const OUTCOME_STYLES: Record<string, string> = {
  success: "text-success bg-success/15",
  timeout: "text-warning bg-warning/15",
  error: "text-danger bg-danger/15",
  skipped: "text-text-tertiary bg-surface-3",
};

// ---- Session row ----

function SessionRow({
  session,
  expanded,
  onToggle,
}: {
  session: AgentSession;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b border-border-subtle last:border-0">
      <button
        className="w-full text-left flex items-center gap-3 py-2.5 px-1 hover:bg-surface-2/50 transition-colors"
        onClick={onToggle}
      >
        {/* Outcome dot */}
        <span
          className={cn(
            "shrink-0 rounded px-1.5 py-0.5 text-xs font-mono",
            OUTCOME_STYLES[session.outcome] ?? OUTCOME_STYLES.skipped
          )}
        >
          {session.outcome}
        </span>

        {/* Agent name */}
        <span className="font-mono text-xs text-text-primary truncate min-w-20 max-w-40">
          {session.agent}
        </span>

        {/* Model */}
        <span className="font-mono text-xs text-text-tertiary truncate max-w-28">
          {session.model}
        </span>

        {/* Duration */}
        <span className="font-mono text-xs text-text-secondary tabular-nums shrink-0">
          {formatDuration(session.duration_ms)}
        </span>

        {/* Turns */}
        <span className="font-mono text-xs text-text-tertiary tabular-nums shrink-0">
          {session.num_turns}t
        </span>

        {/* Cost */}
        <span className="font-mono text-xs text-warning tabular-nums shrink-0">
          ${session.cost_usd.toFixed(3)}
        </span>

        {/* Time */}
        <span className="ml-auto font-mono text-xs text-text-tertiary tabular-nums shrink-0">
          {timeAgo(session.timestamp as string)}
        </span>
      </button>

      {/* Expanded details */}
      {expanded && session.summary && (
        <div className="px-4 pb-3 pt-1">
          <p className="text-xs text-text-secondary whitespace-pre-wrap leading-relaxed bg-surface-1 rounded p-2 border border-border-subtle">
            {session.summary}
          </p>
        </div>
      )}
    </div>
  );
}

// ---- Agent summary card ----

function AgentSummaryCard({
  agent,
  sessions,
}: {
  agent: string;
  sessions: AgentSession[];
}) {
  const totalCost = sessions.reduce((s, x) => s + x.cost_usd, 0);
  const avgDuration =
    sessions.reduce((s, x) => s + x.duration_ms, 0) / sessions.length;
  const successRate =
    sessions.filter((s) => s.outcome === "success").length / sessions.length;
  const errorCount = sessions.filter((s) => s.outcome === "error").length;

  return (
    <div className="rounded-[3px] border border-border-subtle bg-surface-1 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-text-primary font-medium truncate">
          {agent}
        </span>
        <SystemBadge variant={errorCount > 0 ? "warn" : "live"}>
          {sessions.length} sessions
        </SystemBadge>
      </div>
      <div className="grid grid-cols-4 gap-2 text-xs font-mono">
        <div>
          <p className="text-text-tertiary">Cost</p>
          <p className="text-text-primary tabular-nums">${totalCost.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-text-tertiary">Avg Time</p>
          <p className="text-text-primary tabular-nums">
            {formatDuration(avgDuration)}
          </p>
        </div>
        <div>
          <p className="text-text-tertiary">Success</p>
          <p
            className={cn(
              "tabular-nums",
              successRate >= 0.9 ? "text-success" : "text-warning"
            )}
          >
            {Math.round(successRate * 100)}%
          </p>
        </div>
        <div>
          <p className="text-text-tertiary">Errors</p>
          <p
            className={cn(
              "tabular-nums",
              errorCount > 0 ? "text-danger" : "text-text-primary"
            )}
          >
            {errorCount}
          </p>
        </div>
      </div>
    </div>
  );
}

// ---- Main view ----

export function AgentsView() {
  const { data: sessions, isLoading } = useSessions(100);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "success" | "error" | "timeout">("all");

  // Group by agent
  const byAgent = useMemo(() => {
    const map = new Map<string, AgentSession[]>();
    for (const s of sessions ?? []) {
      const list = map.get(s.agent) ?? [];
      list.push(s);
      map.set(s.agent, list);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1].length - a[1].length);
  }, [sessions]);

  // Filtered sessions
  const filtered = useMemo(() => {
    const all = sessions ?? [];
    if (filter === "all") return all;
    return all.filter((s) => s.outcome === filter);
  }, [sessions, filter]);

  // Sort by timestamp descending
  const sorted = useMemo(
    () =>
      [...filtered].sort(
        (a, b) => parseTs(b.timestamp) - parseTs(a.timestamp)
      ),
    [filtered]
  );

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Agents</h1>
          <p className="text-xs text-text-tertiary">
            Session telemetry — {sessions?.length ?? 0} sessions loaded
          </p>
        </div>

        {/* Filter */}
        <div className="flex gap-1">
          {(["all", "success", "error", "timeout"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-mono transition-colors",
                filter === f
                  ? "bg-surface-3 text-text-primary"
                  : "text-text-tertiary hover:text-text-secondary"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Agent summary cards */}
      {byAgent.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {byAgent.slice(0, 6).map(([agent, agentSessions]) => (
            <AgentSummaryCard
              key={agent}
              agent={agent}
              sessions={agentSessions}
            />
          ))}
        </div>
      )}

      {/* Session log */}
      <SystemCard>
        <SystemCardHeader
          action={
            <span className="text-xs font-mono text-text-tertiary tabular-nums">
              {filtered.length} session{filtered.length !== 1 ? "s" : ""}
            </span>
          }
        >
          Session Log
        </SystemCardHeader>
        <SystemCardBody className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Shimmer key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : sorted.length === 0 ? (
            <div className="p-4">
              <EmptyState compact heading="No sessions recorded" />
            </div>
          ) : (
            <div className="px-3">
              {sorted.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  expanded={expandedId === session.id}
                  onToggle={() =>
                    setExpandedId((prev) =>
                      prev === session.id ? null : session.id
                    )
                  }
                />
              ))}
            </div>
          )}
        </SystemCardBody>
      </SystemCard>
    </div>
  );
}
