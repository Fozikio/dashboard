// ============================================================================
// ThreadsView — main threads page
// ============================================================================

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";
import { useThreads } from "@/hooks/use-threads";
import { ThreadCard } from "./ThreadCard";
import { ThreadFilterBar } from "./ThreadFilterBar";
import { CreateThreadForm } from "./CreateThreadForm";
import type { ThreadQuery } from "@/types";

export function ThreadsView() {
  const filter = useUIStore((s) => s.threadsFilter);
  const setFilter = useUIStore((s) => s.setThreadsFilter);

  const [showCreateForm, setShowCreateForm] = useState(false);

  // Build query from store filter — omit empty strings so API doesn't receive them
  const query: ThreadQuery = {
    status: filter.status || undefined,
    kind: filter.kind as ThreadQuery["kind"] | undefined,
    project: filter.project || undefined,
  };

  const { data, isLoading, isError, error } = useThreads(query);

  const threads = data?.threads ?? [];

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Threads</h1>
          {data && (
            <p className="text-xs text-text-tertiary tabular-nums">
              {data.count} thread{data.count !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        <button
          onClick={() => setShowCreateForm((prev) => !prev)}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            showCreateForm
              ? "bg-surface-3 text-text-secondary"
              : "bg-accent text-white hover:bg-accent-hover"
          )}
        >
          {showCreateForm ? "Cancel" : "New Thread"}
        </button>
      </div>

      {/* Create form */}
      {showCreateForm && (
        <CreateThreadForm
          onCancel={() => setShowCreateForm(false)}
          onCreated={() => setShowCreateForm(false)}
        />
      )}

      {/* Filter bar */}
      <ThreadFilterBar
        status={filter.status}
        kind={filter.kind}
        project={filter.project}
        onStatusChange={(status) => setFilter({ status })}
        onKindChange={(kind) => setFilter({ kind })}
        onProjectChange={(project) => setFilter({ project })}
      />

      {/* Thread list */}
      <div className="flex-1 overflow-auto">
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <p className="text-sm text-text-tertiary">Loading threads...</p>
          </div>
        )}

        {isError && (
          <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3">
            <p className="text-sm text-danger">
              {error instanceof Error ? error.message : "Failed to load threads"}
            </p>
          </div>
        )}

        {!isLoading && !isError && threads.length === 0 && (
          <div className="flex items-center justify-center py-16">
            <p className="text-sm text-text-tertiary">No threads match the current filters.</p>
          </div>
        )}

        {!isLoading && !isError && threads.length > 0 && (
          <div className="space-y-2">
            {threads.map((thread) => (
              <ThreadCard key={thread.id} thread={thread} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
