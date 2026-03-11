import { cn } from "@/lib/utils";

/**
 * Shimmer loading placeholder — gradient sweep animation.
 * Use instead of "Loading..." text or animate-pulse divs.
 */
export function Shimmer({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded bg-surface-3",
        "before:absolute before:inset-0",
        "before:bg-gradient-to-r before:from-transparent before:via-white/[0.04] before:to-transparent",
        "before:animate-[shimmer_1.5s_ease-in-out_infinite]",
        className,
      )}
    />
  );
}
