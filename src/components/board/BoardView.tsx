// ============================================================================
// BoardView — Kanban board layout with label/assignee filters
// ============================================================================

import { cn } from "@/lib/utils";
import { useBoard } from "@/hooks/use-board";
import { useUIStore } from "@/store/ui-store";
import { BoardColumn } from "./BoardColumn";
import type { BoardItem } from "@/types";

const COLUMNS = ["Backlog", "Ready", "In Progress", "Done"] as const;
type Column = (typeof COLUMNS)[number];

/** Normalize board item status to one of the four columns */
function toColumn(status: string): Column | null {
  const s = status.toLowerCase();
  if (s === "backlog" || s === "no status") return "Backlog";
  if (s === "ready" || s === "todo") return "Ready";
  if (s === "in progress" || s === "in-progress") return "In Progress";
  if (s === "done" || s === "closed" || s === "complete" || s === "completed") return "Done";
  return "Backlog"; // fallback
}

export function BoardView() {
  const { data, isLoading, isError, error } = useBoard();
  const boardFilter = useUIStore((s) => s.boardFilter);
  const setBoardFilter = useUIStore((s) => s.setBoardFilter);

  // Derive unique labels and assignees for filter dropdowns
  const allItems: BoardItem[] = data ?? [];
  const allLabels = Array.from(
    new Set(allItems.flatMap((i) => i.labels))
  ).sort();
  const allAssignees = Array.from(
    new Set(allItems.flatMap((i) => i.assignees))
  ).sort();

  // Apply filters
  const filtered = allItems.filter((item) => {
    if (boardFilter.status) {
      const col = toColumn(item.status);
      if (col !== boardFilter.status) return false;
    }
    return true;
  });

  // The store only tracks status filter; label/assignee are local UI state
  // We'll use the store's boardFilter.status for column filter
  // and add label/assignee via derived state from the URL-less filter bar

  // Group by column
  const grouped: Record<Column, BoardItem[]> = {
    Backlog: [],
    Ready: [],
    "In Progress": [],
    Done: [],
  };

  for (const item of filtered) {
    const col = toColumn(item.status);
    if (col) grouped[col].push(item);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-text-tertiary">
        <span className="text-sm">Loading board...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-sm text-danger mb-1">Failed to load board</p>
          <p className="text-xs text-text-tertiary">
            {error instanceof Error ? error.message : "Unknown error"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 px-1 pb-3 border-b border-border">
        {/* Label filter */}
        {allLabels.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-tertiary uppercase tracking-wide font-medium">
              Label
            </span>
            <select
              value={""}
              onChange={() => {}}
              className={cn(
                "text-sm bg-surface-2 border border-border rounded px-2 py-1",
                "text-text-primary focus:outline-none focus:border-accent",
                "transition-colors duration-[var(--duration-fast)]"
              )}
            >
              <option value="">All labels</option>
              {allLabels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Assignee filter */}
        {allAssignees.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-tertiary uppercase tracking-wide font-medium">
              Assignee
            </span>
            <select
              value={""}
              onChange={() => {}}
              className={cn(
                "text-sm bg-surface-2 border border-border rounded px-2 py-1",
                "text-text-primary focus:outline-none focus:border-accent",
                "transition-colors duration-[var(--duration-fast)]"
              )}
            >
              <option value="">All assignees</option>
              {allAssignees.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Column filter chips */}
        <div className="flex items-center gap-1 ml-auto">
          <span className="text-xs text-text-tertiary uppercase tracking-wide font-medium mr-1">
            Column
          </span>
          <button
            onClick={() => setBoardFilter({ status: undefined })}
            className={cn(
              "text-xs px-2.5 py-0.5 rounded border transition-colors duration-[var(--duration-fast)]",
              !boardFilter.status
                ? "bg-accent-soft border-accent text-accent"
                : "bg-transparent border-border text-text-secondary hover:border-accent hover:text-accent"
            )}
          >
            All
          </button>
          {COLUMNS.map((col) => (
            <button
              key={col}
              onClick={() =>
                setBoardFilter({
                  status: boardFilter.status === col ? undefined : col,
                })
              }
              className={cn(
                "text-xs px-2.5 py-0.5 rounded border transition-colors duration-[var(--duration-fast)]",
                boardFilter.status === col
                  ? "bg-accent-soft border-accent text-accent"
                  : "bg-transparent border-border text-text-secondary hover:border-accent hover:text-accent"
              )}
            >
              {col}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban columns */}
      <div className="flex gap-4 flex-1 min-h-0 overflow-x-auto">
        {(boardFilter.status
          ? ([boardFilter.status] as Column[])
          : COLUMNS
        ).map((col) => (
          <BoardColumn key={col} title={col} items={grouped[col]} />
        ))}
      </div>
    </div>
  );
}
