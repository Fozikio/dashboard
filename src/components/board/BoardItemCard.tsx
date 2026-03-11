// ============================================================================
// BoardItemCard — Single kanban card
// ============================================================================

import { cn } from "@/lib/utils";
import type { BoardItem } from "@/types";

interface BoardItemCardProps {
  item: BoardItem;
}

/** Derive initials from a GitHub login */
function initials(login: string): string {
  return login.slice(0, 2).toUpperCase();
}

export function BoardItemCard({ item }: BoardItemCardProps) {
  function handleClick() {
    window.open(item.url, "_blank", "noopener,noreferrer");
  }

  return (
    <button
      onClick={handleClick}
      className={cn(
        "w-full text-left bg-surface-2 border border-border rounded-lg p-3",
        "hover:border-accent hover:bg-surface-3 transition-colors duration-[var(--duration-fast)]",
        "focus:outline-none focus:ring-1 focus:ring-accent"
      )}
    >
      {/* Issue number + linked PR indicator */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-mono text-xs text-text-tertiary tabular-nums">
          #{item.number}
        </span>
        {item.linkedPr && (
          <span
            className={cn(
              "text-xs px-1.5 py-0.5 rounded font-mono",
              item.linkedPr.state === "MERGED"
                ? "bg-success/15 text-success"
                : item.linkedPr.state === "OPEN"
                ? "bg-accent-soft text-accent"
                : "bg-surface-3 text-text-tertiary"
            )}
            title={`PR: ${item.linkedPr.state}`}
          >
            PR
          </span>
        )}
      </div>

      {/* Title */}
      <p className="text-sm text-text-primary leading-snug mb-2 line-clamp-2">
        {item.title}
      </p>

      {/* Labels */}
      {item.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {item.labels.map((label) => (
            <span
              key={label}
              className="text-xs px-1.5 py-0.5 rounded-full bg-accent-soft text-accent border border-accent/20"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {/* Assignees */}
      {item.assignees.length > 0 && (
        <div className="flex items-center gap-1 mt-1">
          {item.assignees.map((login) => (
            <span
              key={login}
              title={login}
              className={cn(
                "inline-flex items-center justify-center",
                "w-5 h-5 rounded-full bg-surface-3 border border-border",
                "font-mono text-[10px] text-text-secondary"
              )}
            >
              {initials(login)}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}
