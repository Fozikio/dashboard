// ============================================================================
// WipCard — Compact board item for the Home WIP section
// ============================================================================

import { cn, truncate } from "@/lib/utils";
import type { BoardItem } from "@/types";

interface WipCardProps {
  item: BoardItem;
}

export function WipCard({ item }: WipCardProps) {
  function handleClick() {
    window.open(item.url, "_blank", "noopener,noreferrer");
  }

  return (
    <button
      onClick={handleClick}
      className={cn(
        "bg-surface-2 rounded px-3 py-2 text-left",
        "border border-border-subtle",
        "hover:border-accent hover:bg-surface-3 transition-colors duration-[var(--duration-fast)]",
        "focus:outline-none focus:ring-1 focus:ring-accent",
        "min-w-0"
      )}
    >
      <span className="block font-mono text-xs text-text-tertiary tabular-nums mb-1">
        #{item.number}
      </span>
      <span className="block text-sm text-text-primary leading-snug">
        {truncate(item.title, 60)}
      </span>
    </button>
  );
}
