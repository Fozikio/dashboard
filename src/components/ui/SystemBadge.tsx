import { cn } from "@/lib/utils";

type SystemBadgeVariant = "default" | "live" | "ready" | "warn" | "danger";

const variantStyles: Record<SystemBadgeVariant, string> = {
  default: "border-border/60 text-text-tertiary",
  live:    "border-[oklch(0.60_0.15_155_/_0.4)] text-success",
  ready:   "border-[oklch(0.60_0.12_230_/_0.4)] text-info",
  warn:    "border-[oklch(0.65_0.15_75_/_0.4)] text-warning",
  danger:  "border-[oklch(0.55_0.15_25_/_0.4)] text-danger",
};

/**
 * Uppercase system-style tag badge — "LIVE", "3 BLOCKED", etc.
 * Optionally shows a pulsing dot (for live states).
 */
export function SystemBadge({
  children,
  variant = "default",
  dot = false,
  className,
  ...props
}: {
  children: React.ReactNode;
  variant?: SystemBadgeVariant;
  dot?: boolean;
  className?: string;
} & Omit<React.ComponentProps<"span">, "children" | "className">) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-1.5 py-0.5 font-mono text-[0.625rem] font-medium uppercase tracking-[0.08em] leading-none",
        variantStyles[variant],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            "size-1.5 rounded-full shrink-0",
            variant === "live" ? "bg-success animate-pulse" : "bg-current",
          )}
        />
      )}
      {children}
    </span>
  );
}
