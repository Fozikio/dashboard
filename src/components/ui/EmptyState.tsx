import { cn } from "@/lib/utils";

interface EmptyStateProps {
  /** "empty" for no data; "error" for failed load. */
  variant?: "empty" | "error";
  heading: string;
  description?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  /** Reduce padding for inline use (e.g., sidebar widget). */
  compact?: boolean;
  className?: string;
}

/**
 * Reusable empty/error state with heading, description, and optional action.
 * Includes role="status" and aria-live for screen readers.
 */
export function EmptyState({
  variant = "empty",
  heading,
  description,
  action,
  compact,
  className,
}: EmptyStateProps) {
  const isError = variant === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "text-center max-w-xs mx-auto",
        compact ? "py-4" : "py-10",
        className,
      )}
    >
      <p
        className={cn(
          "text-sm font-medium",
          isError ? "text-danger" : "text-text-secondary",
        )}
      >
        {heading}
      </p>
      {description && (
        <p className="text-xs text-text-tertiary mt-1.5 leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-3 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-surface-2 text-text-secondary hover:text-text-primary hover:bg-surface-3 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
