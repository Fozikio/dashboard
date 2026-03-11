// ============================================================================
// ContentView — Content pipeline with state tabs, pipeline summary, type filter
// ============================================================================

import { cn } from "@/lib/utils";
import { useContent } from "@/hooks/use-content";
import { useUIStore } from "@/store/ui-store";
import { ContentCard } from "./ContentCard";
import { SystemBadge } from "@/components/ui/SystemBadge";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ContentState, ContentType } from "@/types";

const STATE_TABS: Array<{ label: string; value: ContentState | "all" }> = [
  { label: "All", value: "all" },
  { label: "Idea", value: "idea" },
  { label: "Draft", value: "draft" },
  { label: "Ready", value: "ready" },
  { label: "Published", value: "published" },
];

const CONTENT_TYPES: ContentType[] = [
  "blog",
  "social",
  "devto",
  "reddit",
  "thread",
  "newsletter",
];

export function ContentView() {
  const contentFilter = useUIStore((s) => s.contentFilter);
  const setContentFilter = useUIStore((s) => s.setContentFilter);

  const activeState = (contentFilter.state as ContentState | undefined) ?? undefined;
  const activeType = (contentFilter.type as ContentType | undefined) ?? undefined;

  const queryParams = {
    ...(activeState ? { state: activeState } : {}),
    ...(activeType ? { type: activeType } : {}),
  };

  // Fetch all content for pipeline summary, and filtered for display
  const { data, isLoading, isError, error } = useContent(
    Object.keys(queryParams).length > 0 ? queryParams : undefined
  );
  const { data: allData } = useContent();

  const items = data?.items ?? [];
  const allItems = allData?.items ?? [];

  // Pipeline summary counts
  const stateCounts: Record<string, number> = {};
  for (const item of allItems) {
    stateCounts[item.state] = (stateCounts[item.state] ?? 0) + 1;
  }

  const activeTabValue: ContentState | "all" = activeState ?? "all";

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Pipeline summary */}
      {!isLoading && allItems.length > 0 && (
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-text-tertiary uppercase tracking-wider">Pipeline</span>
          {(["idea", "draft", "ready", "published"] as const).map((state, i, arr) => (
            <span key={state} className="flex items-center gap-1.5">
              <SystemBadge
                variant={state === "ready" ? "warn" : state === "published" ? "live" : "default"}
              >
                {stateCounts[state] ?? 0} {state}
              </SystemBadge>
              {i < arr.length - 1 && (
                <span className="text-text-tertiary">→</span>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        {/* State tabs */}
        <div className="flex items-center gap-1">
          {STATE_TABS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setContentFilter({ state: value === "all" ? undefined : value })}
              className={cn(
                "text-xs px-3 py-1 rounded-[2px] border font-mono uppercase tracking-wider transition-colors",
                activeTabValue === value
                  ? "bg-accent-soft border-accent text-accent"
                  : "bg-transparent border-border-subtle text-text-tertiary hover:border-border hover:text-text-secondary"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Type filter */}
        <div className="flex items-center gap-2">
          <span className="text-[0.625rem] text-text-tertiary uppercase tracking-wider font-mono">
            Type
          </span>
          <select
            value={activeType ?? ""}
            onChange={(e) =>
              setContentFilter({
                type: e.target.value === "" ? undefined : e.target.value,
              })
            }
            className={cn(
              "text-xs font-mono bg-surface-2 border border-border-subtle rounded-[2px] px-2 py-1",
              "text-text-primary focus:outline-none focus:border-accent transition-colors"
            )}
          >
            <option value="">All types</option>
            {CONTENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-xl border border-border-subtle bg-surface-1 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Shimmer className="h-5 w-16 rounded-full" />
                <Shimmer className="h-3 w-14" />
              </div>
              <Shimmer className="h-4 w-full" />
              <Shimmer className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <EmptyState
          variant="error"
          heading="Failed to load content"
          description={error instanceof Error ? error.message : "Unknown error"}
        />
      )}

      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          heading="No content items"
          description={
            activeState || activeType
              ? "Try adjusting your filters."
              : "Create your first content item in cortex."
          }
          action={
            (activeState || activeType)
              ? {
                  label: "Clear filters",
                  onClick: () => setContentFilter({ state: undefined, type: undefined }),
                }
              : undefined
          }
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto pb-2">
          {items.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
