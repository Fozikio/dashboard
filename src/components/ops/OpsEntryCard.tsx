// ============================================================================
// OpsEntryCard — single ops log entry, expandable with inline actions
// ============================================================================

import { useState } from "react";
import { cn, timeAgo } from "@/lib/utils";
import { useOpsUpdate } from "@/hooks/use-ops";
import type { OpsEntry, OpsEntryType, OpsStatus } from "@/types";

// ---- Status dot ----

const STATUS_DOT: Record<OpsStatus, string> = {
  active: "bg-success",
  done: "bg-text-tertiary",
  stale: "bg-warning",
};

const STATUS_LABEL: Record<OpsStatus, string> = {
  active: "active",
  done: "done",
  stale: "stale",
};

// ---- Type badge colors ----

const TYPE_COLORS: Record<OpsEntryType, string> = {
  log: "text-text-secondary border-border",
  instruction: "text-accent border-accent",
  handoff: "text-info border-info",
  milestone: "text-success border-success",
  decision: "text-warning border-warning",
};

// ---- Component ----

interface OpsEntryCardProps {
  entry: OpsEntry;
}

export function OpsEntryCard({ entry }: OpsEntryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const update = useOpsUpdate();

  const isUpdating = update.isPending;

  function markDone() {
    update.mutate({ id: entry.id, status: "done" });
  }

  function markStale() {
    update.mutate({ id: entry.id, status: "stale" });
  }

  const showActions = entry.status === "active";
  const hasExtra =
    entry.blocked ||
    entry.next ||
    entry.keywords.length > 0 ||
    entry.content.length > 140;

  return (
    <div
      className={cn(
        "group border border-border-subtle rounded-lg bg-surface-2 transition-colors",
        "hover:border-border hover:bg-surface-3",
        expanded && "border-border"
      )}
    >
      {/* Header row — always visible */}
      <button
        onClick={() => hasExtra && setExpanded((v) => !v)}
        className={cn(
          "w-full text-left px-4 py-3 flex items-start gap-3",
          hasExtra ? "cursor-pointer" : "cursor-default"
        )}
        aria-expanded={expanded}
      >
        {/* Status dot */}
        <span className="mt-1.5 shrink-0">
          <span
            className={cn(
              "inline-block w-2 h-2 rounded-full",
              STATUS_DOT[entry.status]
            )}
            title={STATUS_LABEL[entry.status]}
          />
        </span>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "text-sm text-text-primary leading-snug",
              !expanded && "line-clamp-2"
            )}
          >
            {entry.content}
          </p>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            {/* Timestamp */}
            <span className="font-mono text-xs text-text-tertiary tabular-nums">
              {timeAgo(entry.created_at)}
            </span>

            {/* Type badge */}
            <span
              className={cn(
                "text-xs px-1.5 py-0 border rounded-full",
                TYPE_COLORS[entry.type]
              )}
            >
              {entry.type}
            </span>

            {/* Project badge */}
            {entry.project && (
              <span className="text-xs px-1.5 py-0 border border-accent rounded-full text-accent bg-accent-soft">
                {entry.project}
              </span>
            )}

            {/* Session type */}
            <span className="text-xs text-text-tertiary">{entry.session_type}</span>
          </div>
        </div>

        {/* Expand chevron */}
        {hasExtra && (
          <span
            className={cn(
              "shrink-0 mt-1 text-text-tertiary transition-transform duration-[var(--duration-fast)]",
              expanded && "rotate-180"
            )}
            aria-hidden
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M3 5l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        )}
      </button>

      {/* Expanded area */}
      {expanded && (
        <div className="px-4 pb-3 space-y-3 border-t border-border-subtle">
          {/* Full content (already shown above, but repeat if clamped) */}
          {entry.content.length > 140 && (
            <p className="text-sm text-text-primary leading-relaxed pt-3">
              {entry.content}
            </p>
          )}

          {/* next / blocked */}
          {(entry.next || entry.blocked) && (
            <div className="space-y-1.5 pt-1">
              {entry.next && (
                <div className="flex gap-2">
                  <span className="text-xs font-medium text-text-tertiary w-14 shrink-0 pt-0.5">
                    Next
                  </span>
                  <p className="text-xs text-text-secondary">{entry.next}</p>
                </div>
              )}
              {entry.blocked && (
                <div className="flex gap-2">
                  <span className="text-xs font-medium text-danger w-14 shrink-0 pt-0.5">
                    Blocked
                  </span>
                  <p className="text-xs text-text-secondary">{entry.blocked}</p>
                </div>
              )}
            </div>
          )}

          {/* Keywords */}
          {entry.keywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {entry.keywords.map((kw) => (
                <span
                  key={kw}
                  className="text-xs px-1.5 py-0 bg-surface-3 border border-border rounded text-text-tertiary"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}

          {/* Actions */}
          {showActions && (
            <div className="flex gap-2 pt-1">
              <button
                onClick={markDone}
                disabled={isUpdating}
                className={cn(
                  "text-xs px-2.5 py-1 rounded border border-success text-success",
                  "hover:bg-success hover:text-surface-0 transition-colors duration-[var(--duration-fast)]",
                  "disabled:opacity-40 disabled:pointer-events-none"
                )}
              >
                Mark Done
              </button>
              <button
                onClick={markStale}
                disabled={isUpdating}
                className={cn(
                  "text-xs px-2.5 py-1 rounded border border-warning text-warning",
                  "hover:bg-warning hover:text-surface-0 transition-colors duration-[var(--duration-fast)]",
                  "disabled:opacity-40 disabled:pointer-events-none"
                )}
              >
                Mark Stale
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
