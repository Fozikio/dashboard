// ============================================================================
// ContentView — Content pipeline with state tabs and type filter
// ============================================================================

import { cn } from "@/lib/utils";
import { useContent } from "@/hooks/use-content";
import { useUIStore } from "@/store/ui-store";
import { ContentCard } from "./ContentCard";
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

  const { data, isLoading, isError, error } = useContent(
    Object.keys(queryParams).length > 0 ? queryParams : undefined
  );

  const items = data?.items ?? [];

  function handleStateTab(value: ContentState | "all") {
    setContentFilter({ state: value === "all" ? undefined : value });
  }

  function handleTypeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setContentFilter({
      type: e.target.value === "" ? undefined : e.target.value,
    });
  }

  const activeTabValue: ContentState | "all" = activeState ?? "all";

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
        {/* State tabs */}
        <div className="flex items-center gap-1">
          {STATE_TABS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => handleStateTab(value)}
              className={cn(
                "text-xs px-3 py-1 rounded border transition-colors duration-[var(--duration-fast)]",
                activeTabValue === value
                  ? "bg-accent-soft border-accent text-accent"
                  : "bg-transparent border-border text-text-secondary hover:border-accent hover:text-accent"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Type filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-tertiary uppercase tracking-wide font-medium">
            Type
          </span>
          <select
            value={activeType ?? ""}
            onChange={handleTypeChange}
            className={cn(
              "text-sm bg-surface-2 border border-border rounded px-2 py-1",
              "text-text-primary focus:outline-none focus:border-accent",
              "transition-colors duration-[var(--duration-fast)]"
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
        <div className="flex items-center justify-center flex-1 text-text-tertiary">
          <span className="text-sm">Loading content...</span>
        </div>
      )}

      {isError && (
        <div className="flex items-center justify-center flex-1">
          <div className="text-center">
            <p className="text-sm text-danger mb-1">Failed to load content</p>
            <p className="text-xs text-text-tertiary">
              {error instanceof Error ? error.message : "Unknown error"}
            </p>
          </div>
        </div>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <div className="flex items-center justify-center flex-1 text-text-tertiary">
          <p className="text-sm">No content items</p>
        </div>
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
