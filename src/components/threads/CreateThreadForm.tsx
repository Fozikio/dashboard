// ============================================================================
// CreateThreadForm — inline form for creating a new thread
// ============================================================================

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useCreateThread } from "@/hooks/use-threads";
import type { ThreadKind, ThreadInput } from "@/types";

const KIND_OPTIONS: ThreadKind[] = [
  "work",
  "exploration",
  "creative",
  "revenue",
  "meta",
];

interface CreateThreadFormProps {
  onCancel: () => void;
  onCreated?: () => void;
}

export function CreateThreadForm({ onCancel, onCreated }: CreateThreadFormProps) {
  const createThread = useCreateThread();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<ThreadKind>("work");
  const [priority, setPriority] = useState(5);
  const [nextStep, setNextStep] = useState("");
  const [project, setProject] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const input: ThreadInput = {
      title: title.trim(),
      body: body.trim(),
      kind,
      priority,
      next_step: nextStep.trim() || undefined,
      project: project.trim() || undefined,
      tags: tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };

    createThread.mutate(input, {
      onSuccess: () => {
        onCreated?.();
        onCancel();
      },
    });
  }

  const isSubmitting = createThread.isPending;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-border bg-surface-2 p-4 space-y-3"
    >
      <h3 className="text-sm font-semibold text-text-primary">New Thread</h3>

      {/* Title */}
      <div>
        <label className="block text-xs text-text-tertiary mb-1">
          Title <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Thread title..."
          required
          className={cn(
            "w-full rounded-md border border-border bg-surface-1 px-3 py-1.5 text-sm",
            "text-text-primary placeholder:text-text-tertiary",
            "focus:border-accent focus:outline-none"
          )}
        />
      </div>

      {/* Body */}
      <div>
        <label className="block text-xs text-text-tertiary mb-1">Body</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What's this thread about?"
          rows={3}
          className={cn(
            "w-full rounded-md border border-border bg-surface-1 px-3 py-1.5 text-sm",
            "text-text-primary placeholder:text-text-tertiary resize-none",
            "focus:border-accent focus:outline-none"
          )}
        />
      </div>

      {/* Kind + Priority row */}
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-xs text-text-tertiary mb-1">Kind</label>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as ThreadKind)}
            className={cn(
              "w-full rounded-md border border-border bg-surface-1 px-3 py-1.5 text-sm",
              "text-text-secondary focus:border-accent focus:outline-none"
            )}
          >
            {KIND_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {k.charAt(0).toUpperCase() + k.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="block text-xs text-text-tertiary mb-1">
            Priority: <span className="text-text-primary tabular-nums">{priority}</span>
          </label>
          <input
            type="range"
            min={0}
            max={10}
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
            className="w-full accent-[oklch(0.65_0.18_275)]"
          />
        </div>
      </div>

      {/* Next step */}
      <div>
        <label className="block text-xs text-text-tertiary mb-1">Next Step</label>
        <input
          type="text"
          value={nextStep}
          onChange={(e) => setNextStep(e.target.value)}
          placeholder="Immediate next action..."
          className={cn(
            "w-full rounded-md border border-border bg-surface-1 px-3 py-1.5 text-sm",
            "text-text-primary placeholder:text-text-tertiary",
            "focus:border-accent focus:outline-none"
          )}
        />
      </div>

      {/* Project + Tags row */}
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-xs text-text-tertiary mb-1">Project</label>
          <input
            type="text"
            value={project}
            onChange={(e) => setProject(e.target.value)}
            placeholder="project-name"
            className={cn(
              "w-full rounded-md border border-border bg-surface-1 px-3 py-1.5 text-sm",
              "text-text-primary placeholder:text-text-tertiary font-mono",
              "focus:border-accent focus:outline-none"
            )}
          />
        </div>

        <div className="flex-1">
          <label className="block text-xs text-text-tertiary mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="tag1, tag2"
            className={cn(
              "w-full rounded-md border border-border bg-surface-1 px-3 py-1.5 text-sm",
              "text-text-primary placeholder:text-text-tertiary",
              "focus:border-accent focus:outline-none"
            )}
          />
        </div>
      </div>

      {/* Error */}
      {createThread.isError && (
        <p className="text-xs text-danger">
          {createThread.error instanceof Error
            ? createThread.error.message
            : "Failed to create thread"}
        </p>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm text-text-secondary",
            "hover:bg-surface-3 transition-colors"
          )}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !title.trim()}
          className={cn(
            "rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white",
            "hover:bg-accent-hover transition-colors",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          {isSubmitting ? "Creating..." : "Create Thread"}
        </button>
      </div>
    </form>
  );
}
