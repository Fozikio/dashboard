// ============================================================================
// ContentCard — Single content pipeline card
// ============================================================================

import { cn, timeAgo } from "@/lib/utils";
import { useUpdateContent } from "@/hooks/use-content";
import type { Content, ContentState } from "@/types";

const STATE_PROGRESSION: Record<ContentState, ContentState | null> = {
  idea: "draft",
  draft: "ready",
  ready: "published",
  published: null,
  archived: null,
};

const STATE_DOT: Record<ContentState, string> = {
  idea: "bg-text-tertiary",
  draft: "bg-info",
  ready: "bg-warning",
  published: "bg-success",
  archived: "bg-text-tertiary opacity-50",
};

const STATE_LABEL: Record<ContentState, string> = {
  idea: "Idea",
  draft: "Draft",
  ready: "Ready",
  published: "Published",
  archived: "Archived",
};

const STATE_TEXT: Record<ContentState, string> = {
  idea: "text-text-tertiary",
  draft: "text-info",
  ready: "text-warning",
  published: "text-success",
  archived: "text-text-tertiary",
};

const TYPE_COLORS: Record<string, string> = {
  blog: "bg-accent-soft text-accent",
  social: "bg-success/15 text-success",
  devto: "bg-info/15 text-info",
  reddit: "bg-warning/15 text-warning",
  thread: "bg-danger/15 text-danger",
  newsletter: "bg-surface-3 text-text-secondary",
};

interface ContentCardProps {
  item: Content;
}

export function ContentCard({ item }: ContentCardProps) {
  const update = useUpdateContent();
  const nextState = STATE_PROGRESSION[item.state];

  function handleAdvance() {
    if (!nextState) return;
    update.mutate({ id: item.id, state: nextState });
  }

  const typeColor = TYPE_COLORS[item.type] ?? "bg-surface-3 text-text-secondary";

  return (
    <div
      className={cn(
        "bg-surface-1 border border-border rounded-lg p-4",
        "flex flex-col gap-2",
        item.state === "archived" && "opacity-60"
      )}
    >
      {/* Header row: type badge + state dot */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-xs px-2 py-0.5 rounded-full font-medium",
            typeColor
          )}
        >
          {item.type}
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", STATE_DOT[item.state])}
            aria-hidden
          />
          <span className={cn("text-xs font-medium", STATE_TEXT[item.state])}>
            {STATE_LABEL[item.state]}
          </span>
        </div>
      </div>

      {/* Title */}
      <p className="text-sm text-text-primary leading-snug font-medium line-clamp-2">
        {item.title}
      </p>

      {/* Tags */}
      {item.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="text-xs px-1.5 py-0.5 rounded-full bg-surface-2 text-text-tertiary border border-border-subtle"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Published URLs */}
      {item.state === "published" && item.published_urls && item.published_urls.length > 0 && (
        <div className="flex flex-col gap-0.5">
          {item.published_urls.map((url) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-accent hover:underline truncate"
            >
              {url}
            </a>
          ))}
        </div>
      )}

      {/* Footer: date + action */}
      <div className="flex items-center justify-between mt-auto pt-1">
        <span className="text-xs text-text-tertiary tabular-nums">
          {timeAgo(item.created_at)}
        </span>
        {nextState && (
          <button
            onClick={handleAdvance}
            disabled={update.isPending}
            className={cn(
              "text-xs px-2.5 py-1 rounded border transition-colors duration-[var(--duration-fast)]",
              "border-border text-text-secondary",
              "hover:border-accent hover:text-accent",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
          >
            {update.isPending ? "..." : `→ ${STATE_LABEL[nextState]}`}
          </button>
        )}
      </div>
    </div>
  );
}
