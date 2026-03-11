// ============================================================================
// ThreadCard — single thread row with expand, inline actions, resolve
// ============================================================================

import { useState } from "react";
import { cn, timeAgo, truncate, formatDateTime } from "@/lib/utils";
import { useUpdateThread, useResolveThread } from "@/hooks/use-threads";
import type { Thread, ThreadStatus, ThreadKind } from "@/types";

// ---- Style maps ----

const KIND_STYLES: Record<ThreadKind, string> = {
  work: "bg-info/15 text-info",
  exploration: "bg-[oklch(0.55_0.18_290/0.15)] text-[oklch(0.65_0.18_290)]",
  creative: "bg-warning/15 text-warning",
  revenue: "bg-success/15 text-success",
  meta: "bg-surface-3 text-text-secondary",
};

const STATUS_DOT: Record<ThreadStatus, string> = {
  open: "bg-info",
  active: "bg-success",
  blocked: "bg-danger",
  parked: "bg-[oklch(0.45_0.01_260)]",
  resolved: "bg-[oklch(0.35_0.01_260)]",
};

const STATUS_OPTIONS: ThreadStatus[] = ["open", "active", "blocked", "parked"];

// ---- Priority bar ----

function PriorityBar({ value }: { value: number }) {
  const pct = Math.round((Math.max(0, Math.min(10, value)) / 10) * 100);
  const colorClass =
    value >= 8
      ? "bg-danger"
      : value >= 5
      ? "bg-warning"
      : "bg-[oklch(0.45_0.01_260)]";

  return (
    <div className="h-1 w-16 rounded-full bg-surface-3 overflow-hidden">
      <div
        className={cn("h-full rounded-full transition-all", colorClass)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ---- Resolve input ----

function ResolveInput({
  threadId,
  onDone,
}: {
  threadId: string;
  onDone: () => void;
}) {
  const [text, setText] = useState("");
  const resolve = useResolveThread();

  function submit() {
    if (!text.trim()) return;
    resolve.mutate(
      { id: threadId, resolution: text.trim() },
      { onSuccess: onDone }
    );
  }

  return (
    <div className="flex gap-2 mt-2">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Resolution note..."
        autoFocus
        onKeyDown={(e) => e.key === "Enter" && submit()}
        className={cn(
          "flex-1 rounded-md border border-border bg-surface-1 px-2 py-1 text-xs",
          "text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none"
        )}
      />
      <button
        onClick={submit}
        disabled={resolve.isPending || !text.trim()}
        className={cn(
          "rounded-md bg-success/20 px-2 py-1 text-xs text-success",
          "hover:bg-success/30 transition-colors disabled:opacity-50"
        )}
      >
        {resolve.isPending ? "..." : "Resolve"}
      </button>
      <button
        onClick={onDone}
        className="rounded-md px-2 py-1 text-xs text-text-tertiary hover:text-text-secondary"
      >
        Cancel
      </button>
    </div>
  );
}

// ---- Next step inline edit ----

function NextStepEdit({
  threadId,
  current,
  onDone,
}: {
  threadId: string;
  current: string;
  onDone: () => void;
}) {
  const [value, setValue] = useState(current);
  const update = useUpdateThread();

  function save() {
    update.mutate({ id: threadId, next_step: value.trim() }, { onSuccess: onDone });
  }

  return (
    <div className="flex gap-2 mt-1">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") onDone();
        }}
        className={cn(
          "flex-1 rounded border border-border bg-surface-1 px-2 py-0.5 text-xs",
          "text-text-primary focus:border-accent focus:outline-none"
        )}
      />
      <button
        onClick={save}
        disabled={update.isPending}
        className="text-xs text-accent hover:text-accent-hover"
      >
        Save
      </button>
      <button onClick={onDone} className="text-xs text-text-tertiary">
        Cancel
      </button>
    </div>
  );
}

// ---- Main card ----

interface ThreadCardProps {
  thread: Thread;
}

export function ThreadCard({ thread }: ThreadCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showResolve, setShowResolve] = useState(false);
  const [editingNextStep, setEditingNextStep] = useState(false);

  const update = useUpdateThread();

  function handleStatusChange(newStatus: ThreadStatus) {
    update.mutate({ id: thread.id, status: newStatus });
  }

  const isResolved = thread.status === "resolved";

  return (
    <div
      className={cn(
        "rounded-lg border bg-surface-2 transition-colors",
        isResolved ? "border-border-subtle opacity-60" : "border-border hover:border-border"
      )}
    >
      {/* Blocked banner */}
      {thread.status === "blocked" && thread.blocked_by && (
        <div className="rounded-t-lg border-b border-danger/30 bg-danger/10 px-4 py-2">
          <p className="text-xs text-danger">
            <span className="font-semibold">Blocked:</span> {thread.blocked_by}
          </p>
        </div>
      )}

      {/* Card header — always visible */}
      <button
        className="w-full text-left px-4 py-3"
        onClick={() => setExpanded((prev) => !prev)}
      >
        <div className="flex items-start gap-3">
          {/* Status dot */}
          <span
            className={cn(
              "mt-1.5 h-2 w-2 flex-shrink-0 rounded-full",
              STATUS_DOT[thread.status]
            )}
            title={thread.status}
          />

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Title row */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-text-primary leading-snug">
                {thread.title}
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium",
                  KIND_STYLES[thread.kind]
                )}
              >
                {thread.kind}
              </span>
              {thread.project && (
                <span className="font-mono text-xs text-text-tertiary">
                  {thread.project}
                </span>
              )}
            </div>

            {/* Next step preview */}
            {thread.next_step && (
              <p className="mt-0.5 text-xs text-text-secondary">
                {truncate(thread.next_step, 100)}
              </p>
            )}
          </div>

          {/* Right column */}
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <PriorityBar value={thread.priority} />
            <span className="font-mono text-xs text-text-tertiary tabular-nums">
              {timeAgo(thread.created_at)}
            </span>
          </div>
        </div>
      </button>

      {/* Expanded body */}
      {expanded && (
        <div className="border-t border-border-subtle px-4 pb-4 pt-3 space-y-3">
          {/* Body text */}
          {thread.body && (
            <p className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
              {thread.body}
            </p>
          )}

          {/* Updates history */}
          {thread.updates.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wide">
                Updates
              </p>
              <ul className="space-y-1">
                {thread.updates.map((u, i) => (
                  <li key={i} className="flex gap-2 text-xs">
                    <span className="font-mono text-text-tertiary tabular-nums flex-shrink-0">
                      {formatDateTime(u.timestamp)}
                    </span>
                    <span className="text-text-secondary">{u.content}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Related memory IDs */}
          {thread.related_memory_ids.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-1">
                Related Memories
              </p>
              <div className="flex flex-wrap gap-1">
                {thread.related_memory_ids.map((mid) => (
                  <span
                    key={mid}
                    className="font-mono text-xs text-text-tertiary bg-surface-3 rounded px-1.5 py-0.5"
                  >
                    {mid}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Resolution */}
          {isResolved && thread.resolution && (
            <div className="rounded-md bg-success/10 border border-success/20 px-3 py-2">
              <p className="text-xs font-semibold text-success mb-0.5">Resolution</p>
              <p className="text-xs text-text-secondary">{thread.resolution}</p>
            </div>
          )}

          {/* Tags */}
          {thread.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {thread.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded px-1.5 py-0.5 text-xs bg-accent-soft text-accent"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Inline actions */}
          {!isResolved && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-subtle">
              {/* Status change */}
              <select
                value={thread.status}
                onChange={(e) => handleStatusChange(e.target.value as ThreadStatus)}
                disabled={update.isPending}
                className={cn(
                  "rounded-md border border-border bg-surface-1 px-2 py-1 text-xs",
                  "text-text-secondary focus:border-accent focus:outline-none"
                )}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>

              {/* Edit next step */}
              <button
                onClick={() => setEditingNextStep(true)}
                className="rounded-md border border-border px-2 py-1 text-xs text-text-secondary hover:text-text-primary transition-colors"
              >
                Edit next step
              </button>

              {/* Resolve */}
              <button
                onClick={() => setShowResolve(true)}
                className="rounded-md border border-success/40 px-2 py-1 text-xs text-success hover:bg-success/10 transition-colors"
              >
                Resolve
              </button>
            </div>
          )}

          {/* Resolve input */}
          {showResolve && !isResolved && (
            <ResolveInput
              threadId={thread.id}
              onDone={() => setShowResolve(false)}
            />
          )}

          {/* Next step edit */}
          {editingNextStep && (
            <NextStepEdit
              threadId={thread.id}
              current={thread.next_step ?? ""}
              onDone={() => setEditingNextStep(false)}
            />
          )}
        </div>
      )}
    </div>
  );
}
