import { cn } from "@/lib/utils";

/**
 * Terminal/system-style card — flat, minimal radius, monospace.
 * Used for "machine layer" UI: status panels, metrics, system data.
 */
export function SystemCard({
  children,
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-[3px] border border-border-subtle bg-surface-1 font-mono text-xs",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** Header bar with optional right-side action element. */
export function SystemCardHeader({
  children,
  action,
  className,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-3.5 py-2.5 border-b border-border-subtle",
        className,
      )}
    >
      <span className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-text-tertiary">
        {children}
      </span>
      {action && <span className="flex items-center gap-2">{action}</span>}
    </div>
  );
}

/** Body area — just padding, caller supplies content. */
export function SystemCardBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("px-3.5 py-3", className)}>
      {children}
    </div>
  );
}
