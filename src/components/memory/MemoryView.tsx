// ============================================================================
// MemoryView — Browse, filter, and inspect cortex memories
// ============================================================================

import { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn, timeAgo, truncate } from "@/lib/utils";
import { cortex } from "@/lib/cortex-client";
import {
  SystemCard,
  SystemCardHeader,
  SystemCardBody,
} from "@/components/ui/SystemCard";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";

// ---- Types ----

interface Memory {
  id: string;
  content: string;
  nodeType: string;
  tags: string[];
  retentionStrength: number;
  storageStrength: number;
  retrievalStrength: number;
  createdAt: string;
  updatedAt: string;
  source?: string;
  combinedScore: number;
}

// ---- Node type styles ----

const NODE_STYLES: Record<string, string> = {
  concept: "text-accent bg-accent-soft",
  observation: "text-info bg-info/15",
  event: "text-warning bg-warning/15",
  note: "text-text-secondary bg-surface-3",
};

// ---- Retention bar ----

function RetentionBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color =
    pct >= 70 ? "bg-success" : pct >= 40 ? "bg-warning" : "bg-danger";

  return (
    <div className="flex items-center gap-1.5">
      <div className="h-1.5 w-12 rounded-full bg-surface-3 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", color)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs text-text-tertiary tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

// ---- Memory card ----

function MemoryCard({
  memory,
  expanded,
  onToggle,
  onExplore,
}: {
  memory: Memory;
  expanded: boolean;
  onToggle: () => void;
  onExplore: (id: string) => void;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-surface-2 transition-colors",
        expanded ? "border-accent/30" : "border-border hover:border-border"
      )}
    >
      <button
        className="w-full text-left px-4 py-3"
        onClick={onToggle}
      >
        <div className="flex items-start gap-3">
          {/* Node type badge */}
          <span
            className={cn(
              "shrink-0 rounded px-1.5 py-0.5 text-xs font-mono mt-0.5",
              NODE_STYLES[memory.nodeType] ?? NODE_STYLES.note
            )}
          >
            {memory.nodeType}
          </span>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-text-primary leading-snug">
              {expanded ? memory.content : truncate(memory.content, 120)}
            </p>
          </div>

          {/* Right: retention + time */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            <RetentionBar value={memory.retentionStrength} />
            <span className="font-mono text-xs text-text-tertiary tabular-nums">
              {timeAgo(memory.createdAt)}
            </span>
          </div>
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border-subtle px-4 pb-3 pt-3 space-y-2">
          {/* Full content */}
          <p className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
            {memory.content}
          </p>

          {/* Metrics */}
          <div className="flex gap-4 text-xs font-mono text-text-tertiary">
            <span>
              retention:{" "}
              <span className="text-text-secondary">
                {(memory.retentionStrength * 100).toFixed(0)}%
              </span>
            </span>
            <span>
              retrieval:{" "}
              <span className="text-text-secondary">
                {(memory.retrievalStrength * 100).toFixed(0)}%
              </span>
            </span>
            <span>
              combined:{" "}
              <span className="text-text-secondary">
                {memory.combinedScore.toFixed(2)}
              </span>
            </span>
          </div>

          {/* Source */}
          {memory.source && (
            <p className="text-xs text-text-tertiary font-mono">
              source: {memory.source}
            </p>
          )}

          {/* Tags */}
          {memory.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {memory.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded px-1.5 py-0.5 text-xs bg-accent-soft text-accent"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1 border-t border-border-subtle">
            <button
              onClick={() => onExplore(memory.id)}
              className={cn(
                "rounded-md border border-border px-2 py-1 text-xs",
                "text-text-secondary hover:text-accent hover:border-accent/40",
                "transition-colors"
              )}
            >
              Explore neighbors
            </button>
            <span className="font-mono text-xs text-text-tertiary py-1">
              {memory.id.slice(0, 12)}...
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Main view ----

export function MemoryView() {
  const [filter, setFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"salience" | "recent" | "retention">("salience");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["memories"],
    queryFn: () => cortex.memories({ limit: 200 }),
    refetchInterval: 60_000,
  });

  const memories = data?.memories ?? [];

  // Node type counts
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of memories) {
      counts[m.nodeType] = (counts[m.nodeType] ?? 0) + 1;
    }
    return counts;
  }, [memories]);

  // Filter + sort
  const filtered = useMemo(() => {
    let list = filter === "all" ? memories : memories.filter((m) => m.nodeType === filter);

    if (sortBy === "recent") {
      list = [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (sortBy === "retention") {
      list = [...list].sort((a, b) => b.retentionStrength - a.retentionStrength);
    }
    // Default: salience (API already returns sorted by salience desc)

    return list;
  }, [memories, filter, sortBy]);

  // Tag frequency
  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of memories) {
      for (const tag of m.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15);
  }, [memories]);

  const handleExplore = useCallback((id: string) => {
    // Navigate to Explore view — could use a shared store or URL param
    const uiStore = useUIStore.getState();
    uiStore.setActiveView("explore");
  }, []);

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Memories</h1>
          <p className="text-xs text-text-tertiary">
            {memories.length} memories loaded — browse, filter, inspect
          </p>
        </div>

        {/* Sort */}
        <div className="flex gap-1">
          {(["salience", "recent", "retention"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSortBy(s)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-mono transition-colors",
                sortBy === s
                  ? "bg-surface-3 text-text-primary"
                  : "text-text-tertiary hover:text-text-secondary"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Type filter bar */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-mono transition-colors",
            filter === "all"
              ? "bg-surface-3 text-text-primary"
              : "text-text-tertiary hover:text-text-secondary"
          )}
        >
          all ({memories.length})
        </button>
        {Object.entries(typeCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([type, count]) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-mono transition-colors",
                filter === type
                  ? "bg-surface-3 text-text-primary"
                  : "text-text-tertiary hover:text-text-secondary"
              )}
            >
              {type} ({count})
            </button>
          ))}
      </div>

      {/* Main content */}
      <div className="flex gap-4 flex-1 overflow-hidden min-h-0">
        {/* Memory list */}
        <div className="flex-1 overflow-auto space-y-2">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Shimmer key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState compact heading="No memories match filters" />
          ) : (
            filtered.map((memory) => (
              <MemoryCard
                key={memory.id}
                memory={memory}
                expanded={expandedId === memory.id}
                onToggle={() =>
                  setExpandedId((prev) =>
                    prev === memory.id ? null : memory.id
                  )
                }
                onExplore={handleExplore}
              />
            ))
          )}
        </div>

        {/* Sidebar: tag cloud */}
        <div className="w-56 shrink-0 overflow-auto">
          <SystemCard>
            <SystemCardHeader>Top Tags</SystemCardHeader>
            <SystemCardBody>
              {topTags.length === 0 ? (
                <p className="text-xs text-text-tertiary">No tags</p>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {topTags.map(([tag, count]) => (
                    <span
                      key={tag}
                      className="rounded px-1.5 py-0.5 text-xs bg-accent-soft text-accent"
                      title={`${count} memories`}
                    >
                      {tag}
                      <span className="ml-1 text-text-tertiary">{count}</span>
                    </span>
                  ))}
                </div>
              )}
            </SystemCardBody>
          </SystemCard>
        </div>
      </div>
    </div>
  );
}

// Need access to store outside React
import { useUIStore } from "@/store/ui-store";
