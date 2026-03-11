// ============================================================================
// BoardColumn — Single kanban column with header and scrollable card list
// ============================================================================

import { cn } from "@/lib/utils";
import { BoardItemCard } from "./BoardItemCard";
import type { BoardItem } from "@/types";

const WIP_LIMIT = 3;

type ColumnKey = "Backlog" | "Ready" | "In Progress" | "Done";

const COLUMN_COLOR: Record<ColumnKey, string> = {
  Backlog: "text-board-backlog",
  Ready: "text-board-ready",
  "In Progress": "text-board-progress",
  Done: "text-board-done",
};

interface BoardColumnProps {
  title: string;
  items: BoardItem[];
}

export function BoardColumn({ title, items }: BoardColumnProps) {
  const colorClass = COLUMN_COLOR[title as ColumnKey] ?? "text-text-secondary";
  const isInProgress = title === "In Progress";
  const overWip = isInProgress && items.length > WIP_LIMIT;

  return (
    <div className="flex flex-col min-w-0 flex-1">
      {/* Column header */}
      <div
        className={cn(
          "flex items-center gap-2 px-3 py-2 mb-2 rounded-md",
          overWip ? "bg-warning/10" : "bg-surface-1"
        )}
      >
        <span
          className={cn(
            "w-2 h-2 rounded-full flex-shrink-0",
            overWip ? "bg-warning" : colorClass.replace("text-", "bg-")
          )}
          aria-hidden
        />
        <h3
          className={cn(
            "text-xs font-semibold uppercase tracking-wide",
            overWip ? "text-warning" : colorClass
          )}
        >
          {title}
        </h3>
        <span
          className={cn(
            "ml-auto font-mono text-xs tabular-nums px-1.5 py-0.5 rounded",
            overWip
              ? "bg-warning/20 text-warning"
              : "bg-surface-2 text-text-tertiary"
          )}
        >
          {items.length}
        </span>
        {overWip && (
          <span className="text-xs text-warning" title="WIP limit exceeded">
            !
          </span>
        )}
      </div>

      {/* Card list */}
      <div className="flex flex-col gap-2 overflow-y-auto flex-1 min-h-0 pr-0.5">
        {items.length === 0 ? (
          <p className="text-xs text-text-tertiary text-center py-6">
            No items
          </p>
        ) : (
          items.map((item) => <BoardItemCard key={item.id} item={item} />)
        )}
      </div>
    </div>
  );
}
