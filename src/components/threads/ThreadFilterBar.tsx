// ============================================================================
// ThreadFilterBar — status tabs, kind dropdown, project text filter
// ============================================================================

import { cn } from "@/lib/utils";
import type { ThreadStatus, ThreadKind } from "@/types";

const STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: "open", label: "Open" },
  { value: "active", label: "Active" },
  { value: "blocked", label: "Blocked" },
  { value: "parked", label: "Parked" },
  { value: "", label: "All" },
];

const KIND_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "All kinds" },
  { value: "work", label: "Work" },
  { value: "exploration", label: "Exploration" },
  { value: "creative", label: "Creative" },
  { value: "revenue", label: "Revenue" },
  { value: "meta", label: "Meta" },
];

interface ThreadFilterBarProps {
  status?: string;
  kind?: string;
  project?: string;
  onStatusChange: (status: string) => void;
  onKindChange: (kind: string) => void;
  onProjectChange: (project: string) => void;
}

export function ThreadFilterBar({
  status,
  kind,
  project,
  onStatusChange,
  onKindChange,
  onProjectChange,
}: ThreadFilterBarProps) {
  const activeStatus = status ?? "";

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Status pill tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-surface-2 p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onStatusChange(tab.value)}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium transition-colors",
              activeStatus === tab.value
                ? "bg-surface-3 text-text-primary"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Kind dropdown */}
      <select
        value={kind ?? ""}
        onChange={(e) => onKindChange(e.target.value)}
        className={cn(
          "rounded-md border border-border bg-surface-2 px-3 py-1.5 text-sm",
          "text-text-secondary focus:border-accent focus:outline-none focus:text-text-primary"
        )}
      >
        {KIND_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {/* Project text filter */}
      <input
        type="text"
        placeholder="Filter by project..."
        value={project ?? ""}
        onChange={(e) => onProjectChange(e.target.value)}
        className={cn(
          "rounded-md border border-border bg-surface-2 px-3 py-1.5 text-sm",
          "text-text-primary placeholder:text-text-tertiary",
          "focus:border-accent focus:outline-none"
        )}
      />
    </div>
  );
}

// Re-export the type aliases for use in parent components
export type { ThreadStatus, ThreadKind };
