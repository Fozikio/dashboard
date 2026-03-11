// ============================================================================
// ContentCard — Single content pipeline card with GlowCard wrapper
// ============================================================================

import { cn, timeAgo, truncate } from "@/lib/utils";
import { useUpdateContent } from "@/hooks/use-content";
import { GlowCard } from "@/components/ui/GlowCard";
import { SystemBadge } from "@/components/ui/SystemBadge";
import type { Content, ContentState } from "@/types";

const STATE_PROGRESSION: Record<ContentState, ContentState | null> = {
  idea: "draft",
  draft: "ready",
  ready: "published",
  published: null,
  archived: null,
};

const STATE_BADGE_VARIANT: Record<ContentState, "default" | "live" | "ready" | "warn" | "danger"> = {
  idea: "default",
  draft: "ready",
  ready: "warn",
  published: "live",
  archived: "default",
};

const TYPE_COLORS: Record<string, string> = {
  blog: "bg-accent-soft text-accent",
  social: "bg-success/15 text-success",
  devto: "bg-info/15 text-info",
  reddit: "bg-warning/15 text-warning",
  thread: "bg-danger/15 text-danger",
  newsletter: "bg-surface-3 text-text-secondary",
};

export function ContentCard({ item }: { item: Content }) {
  const update = useUpdateContent();
  const nextState = STATE_PROGRESSION[item.state];

  function handleAdvance() {
    if (!nextState) return;
    update.mutate({ id: item.id, state: nextState });
  }

  const typeColor = TYPE_COLORS[item.type] ?? "bg-surface-3 text-text-secondary";

  return (
    <GlowCard className={item.state === "archived" ? "opacity-60" : undefined}>
      <div className="p-4 flex flex-col gap-2.5">
        {/* Header: type badge + state */}
        <div className="flex items-center justify-between gap-2">
          <span className={cn("text-xs px-2 py-0.5 rounded-[2px] font-mono uppercase tracking-wider", typeColor)}>
            {item.type}
          </span>
          <SystemBadge variant={STATE_BADGE_VARIANT[item.state]} dot={item.state === "published"}>
            {item.state}
          </SystemBadge>
        </div>

        {/* Title */}
        <p className="text-sm text-text-primary leading-snug font-medium line-clamp-2">
          {item.title}
        </p>

        {/* Body preview */}
        {item.body && (
          <p className="text-xs text-text-tertiary leading-relaxed line-clamp-2">
            {truncate(item.body, 120)}
          </p>
        )}

        {/* Tags */}
        {item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="text-[0.625rem] px-1.5 py-0.5 rounded-[2px] bg-surface-2 text-text-tertiary border border-border-subtle font-mono"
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
        <div className="flex items-center justify-between mt-auto pt-1 border-t border-border-subtle">
          <span className="text-[0.625rem] text-text-tertiary tabular-nums font-mono">
            {timeAgo(item.created_at)}
          </span>
          {nextState && (
            <button
              onClick={handleAdvance}
              disabled={update.isPending}
              className={cn(
                "text-xs font-mono px-2.5 py-1 rounded-[2px] border transition-colors",
                "border-accent/40 text-accent bg-accent-soft",
                "hover:bg-accent hover:text-surface-0",
                "disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              {update.isPending ? "..." : `→ ${nextState}`}
            </button>
          )}
        </div>
      </div>
    </GlowCard>
  );
}
