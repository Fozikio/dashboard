// ============================================================================
// SessionTrace — Ops entries grouped into session blocks with vertical timeline
// ============================================================================

import { useMemo } from "react";
import { cn, timeAgo } from "@/lib/utils";
import { SystemBadge } from "@/components/ui/SystemBadge";
import { useOpsUpdate } from "@/hooks/use-ops";
import type { OpsEntry, OpsEntryType, OpsStatus } from "@/types";

// ---- Session grouping ----

interface Session {
  id: string;
  sessionRef: string | null;
  sessionType: "interactive" | "cron";
  entries: OpsEntry[];
  startedAt: string;
  endedAt: string;
  projects: string[];
  milestoneCount: number;
  decisionCount: number;
}

const SESSION_GAP_MS = 60 * 60 * 1000; // 1 hour gap = new session (fallback)

function groupIntoSessions(entries: OpsEntry[]): Session[] {
  if (entries.length === 0) return [];

  // Sort chronologically (oldest first) for grouping
  const sorted = [...entries].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  // If entries have session_ref, group by that first
  const hasSessionRefs = sorted.some((e) => e.session_ref);

  if (hasSessionRefs) {
    const refGroups = new Map<string, OpsEntry[]>();
    const noRef: OpsEntry[] = [];

    for (const entry of sorted) {
      if (entry.session_ref) {
        const group = refGroups.get(entry.session_ref) ?? [];
        group.push(entry);
        refGroups.set(entry.session_ref, group);
      } else {
        noRef.push(entry);
      }
    }

    const sessions: Session[] = [];
    for (const group of refGroups.values()) {
      sessions.push(buildSession(group));
    }
    // Fall back to time-proximity for entries without session_ref
    if (noRef.length > 0) {
      sessions.push(...groupByTimeProximity(noRef));
    }

    // Newest first
    return sessions.sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  }

  // Fallback: time-proximity grouping
  return groupByTimeProximity(sorted).reverse();
}

function groupByTimeProximity(sorted: OpsEntry[]): Session[] {
  if (sorted.length === 0) return [];

  const sessions: Session[] = [];
  let current: OpsEntry[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1].created_at).getTime();
    const curr = new Date(sorted[i].created_at).getTime();
    const sameSessionType = sorted[i].session_type === sorted[i - 1].session_type;

    if (curr - prev > SESSION_GAP_MS || !sameSessionType) {
      sessions.push(buildSession(current));
      current = [sorted[i]];
    } else {
      current.push(sorted[i]);
    }
  }
  sessions.push(buildSession(current));
  return sessions;
}

function buildSession(entries: OpsEntry[]): Session {
  const projects = Array.from(
    new Set(entries.map((e) => e.project).filter((p): p is string => !!p))
  );
  return {
    id: entries[0].session_ref ?? entries[0].id + "-session",
    sessionRef: entries[0].session_ref,
    sessionType: entries[0].session_type,
    entries,
    startedAt: entries[0].created_at,
    endedAt: entries[entries.length - 1].created_at,
    projects,
    milestoneCount: entries.filter((e) => e.type === "milestone").length,
    decisionCount: entries.filter((e) => e.type === "decision").length,
  };
}

// ---- Styling ----

const TYPE_ICON: Record<OpsEntryType, { color: string; symbol: string }> = {
  log: { color: "bg-text-tertiary", symbol: "" },
  instruction: { color: "bg-accent", symbol: "" },
  handoff: { color: "bg-info", symbol: "" },
  milestone: { color: "bg-success", symbol: "" },
  decision: { color: "bg-warning", symbol: "" },
};

const TYPE_LABEL_COLORS: Record<OpsEntryType, string> = {
  log: "text-text-tertiary",
  instruction: "text-accent",
  handoff: "text-info",
  milestone: "text-success",
  decision: "text-warning",
};

// ---- Components ----

function SessionHeader({ session }: { session: Session }) {
  const start = new Date(session.startedAt);
  const end = new Date(session.endedAt);
  const durationMs = end.getTime() - start.getTime();
  const durationMin = Math.round(durationMs / 60_000);

  const timeLabel = start.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const timeRange = `${start.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })} – ${end.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })}`;

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-surface-2 border border-border-subtle rounded-t-lg">
      <SystemBadge
        variant={session.sessionType === "cron" ? "default" : "live"}
        dot
      >
        {session.sessionType}
      </SystemBadge>

      <span className="font-mono text-xs text-text-secondary tabular-nums">
        {timeLabel} · {timeRange}
      </span>

      {durationMin > 0 && (
        <span className="font-mono text-xs text-text-tertiary tabular-nums">
          {durationMin < 60
            ? `${durationMin}m`
            : `${Math.floor(durationMin / 60)}h ${durationMin % 60}m`}
        </span>
      )}

      <div className="flex items-center gap-2 ml-auto">
        {session.projects.map((p) => (
          <span
            key={p}
            className="text-xs px-1.5 py-0 border border-accent/40 rounded-[2px] text-accent font-mono"
          >
            {p}
          </span>
        ))}
        <span className="font-mono text-xs text-text-tertiary">
          {session.entries.length} entries
        </span>
        {session.milestoneCount > 0 && (
          <SystemBadge variant="live">{session.milestoneCount} milestone{session.milestoneCount !== 1 ? "s" : ""}</SystemBadge>
        )}
        {session.decisionCount > 0 && (
          <SystemBadge variant="warn">{session.decisionCount} decision{session.decisionCount !== 1 ? "s" : ""}</SystemBadge>
        )}
      </div>
    </div>
  );
}

function TraceEntry({ entry }: { entry: OpsEntry }) {
  const update = useOpsUpdate();
  const icon = TYPE_ICON[entry.type];
  const isImportant = entry.type === "milestone" || entry.type === "decision" || entry.type === "handoff";

  return (
    <div className={cn(
      "flex gap-3 px-4 py-2 group",
      isImportant && "bg-surface-2/50"
    )}>
      {/* Timeline dot + line */}
      <div className="flex flex-col items-center shrink-0 w-4">
        <span className={cn(
          "w-2.5 h-2.5 rounded-full mt-1 shrink-0",
          icon.color,
          isImportant && "ring-2 ring-offset-1 ring-offset-surface-1",
          entry.type === "milestone" && "ring-success/30",
          entry.type === "decision" && "ring-warning/30",
          entry.type === "handoff" && "ring-info/30",
        )} />
        <span className="flex-1 w-px bg-border-subtle mt-1" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pb-1">
        <div className="flex items-start gap-2">
          <p className={cn(
            "text-sm leading-snug flex-1 min-w-0",
            isImportant ? "text-text-primary font-medium" : "text-text-secondary"
          )}>
            {entry.content}
          </p>

          {/* Type label for non-log entries */}
          {entry.type !== "log" && (
            <span className={cn(
              "text-[10px] font-mono uppercase tracking-wider shrink-0 mt-0.5",
              TYPE_LABEL_COLORS[entry.type]
            )}>
              {entry.type}
            </span>
          )}
        </div>

        {/* Meta */}
        <div className="flex items-center gap-2 mt-1">
          <span className="font-mono text-[10px] text-text-tertiary tabular-nums">
            {timeAgo(entry.created_at)}
          </span>

          {entry.project && (
            <span className="text-[10px] text-accent font-mono">{entry.project}</span>
          )}

          {entry.blocked && (
            <span className="text-[10px] text-danger font-mono">
              blocked: {entry.blocked}
            </span>
          )}

          {entry.next && (
            <span className="text-[10px] text-info font-mono">
              next: {entry.next}
            </span>
          )}

          {/* Inline actions */}
          {entry.status === "active" && (
            <div className="flex gap-1.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => update.mutate({ id: entry.id, status: "done" })}
                disabled={update.isPending}
                className="text-[10px] font-mono text-success hover:underline disabled:opacity-40"
              >
                done
              </button>
              <button
                onClick={() => update.mutate({ id: entry.id, status: "stale" })}
                disabled={update.isPending}
                className="text-[10px] font-mono text-warning hover:underline disabled:opacity-40"
              >
                stale
              </button>
            </div>
          )}
        </div>

        {/* Keywords */}
        {entry.keywords.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {entry.keywords.map((kw) => (
              <span
                key={kw}
                className="text-[10px] px-1 py-0 bg-surface-3 border border-border-subtle rounded text-text-tertiary font-mono"
              >
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SessionBlock({ session }: { session: Session }) {
  return (
    <div className="border border-border-subtle rounded-lg overflow-hidden">
      <SessionHeader session={session} />
      <div className="divide-y divide-border-subtle/50">
        {session.entries.map((entry) => (
          <TraceEntry key={entry.id} entry={entry} />
        ))}
      </div>
    </div>
  );
}

// ---- Main export ----

interface SessionTraceProps {
  entries: OpsEntry[];
}

export function SessionTrace({ entries }: SessionTraceProps) {
  const sessions = useMemo(() => groupIntoSessions(entries), [entries]);

  if (sessions.length === 0) return null;

  return (
    <div className="space-y-3">
      {sessions.map((session) => (
        <SessionBlock key={session.id} session={session} />
      ))}
    </div>
  );
}
