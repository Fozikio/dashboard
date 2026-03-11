// ============================================================================
// OpsFilterBar — project dropdown, type chip toggles, status toggle
// ============================================================================

import { cn } from "@/lib/utils";
import type { OpsEntry, OpsEntryType, OpsStatus } from "@/types";

const ENTRY_TYPES: OpsEntryType[] = [
  "log",
  "instruction",
  "handoff",
  "milestone",
  "decision",
];

const STATUS_OPTIONS: Array<{ label: string; value: OpsStatus | "all" }> = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Done", value: "done" },
  { label: "Stale", value: "stale" },
];

interface OpsFilterBarProps {
  entries: OpsEntry[];
  project: string | undefined;
  type: string | undefined;
  status: string | undefined;
  onProjectChange: (project: string | undefined) => void;
  onTypeChange: (type: OpsEntryType | undefined) => void;
  onStatusChange: (status: OpsStatus | undefined) => void;
}

export function OpsFilterBar({
  entries,
  project,
  type,
  status,
  onProjectChange,
  onTypeChange,
  onStatusChange,
}: OpsFilterBarProps) {
  // Derive unique project values from loaded entries plus the current selection
  const projects = Array.from(
    new Set(
      entries
        .map((e) => e.project)
        .filter((p): p is string => p !== null && p !== "")
    )
  ).sort();

  function handleTypeClick(t: OpsEntryType) {
    onTypeChange(type === t ? undefined : t);
  }

  function handleStatusClick(s: OpsStatus | "all") {
    onStatusChange(s === "all" ? undefined : s);
  }

  const activeStatus: OpsStatus | "all" = (status as OpsStatus) ?? "all";

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-border bg-surface-1">
      {/* Project dropdown */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-text-tertiary uppercase tracking-wide font-medium">
          Project
        </span>
        <select
          value={project ?? ""}
          onChange={(e) =>
            onProjectChange(e.target.value === "" ? undefined : e.target.value)
          }
          className={cn(
            "text-sm bg-surface-2 border border-border rounded px-2 py-1",
            "text-text-primary focus:outline-none focus:border-accent",
            "transition-colors duration-[var(--duration-fast)]"
          )}
        >
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Divider */}
      <span className="h-5 w-px bg-border" aria-hidden />

      {/* Type chips */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-text-tertiary uppercase tracking-wide font-medium mr-1">
          Type
        </span>
        {ENTRY_TYPES.map((t) => (
          <button
            key={t}
            onClick={() => handleTypeClick(t)}
            className={cn(
              "text-xs px-2 py-0.5 rounded-full border transition-colors duration-[var(--duration-fast)]",
              type === t
                ? "bg-accent-soft border-accent text-accent"
                : "bg-transparent border-border text-text-secondary hover:border-accent hover:text-accent"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Divider */}
      <span className="h-5 w-px bg-border" aria-hidden />

      {/* Status toggle */}
      <div className="flex items-center gap-1">
        <span className="text-xs text-text-tertiary uppercase tracking-wide font-medium mr-1">
          Status
        </span>
        {STATUS_OPTIONS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => handleStatusClick(value)}
            className={cn(
              "text-xs px-2.5 py-0.5 rounded border transition-colors duration-[var(--duration-fast)]",
              activeStatus === value
                ? "bg-accent-soft border-accent text-accent"
                : "bg-transparent border-border text-text-secondary hover:border-accent hover:text-accent"
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
