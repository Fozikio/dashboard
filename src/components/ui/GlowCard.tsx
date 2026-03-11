import { cn } from "@/lib/utils";

/**
 * Card wrapper with a subtle accent glow on hover.
 * The glow gradient sits behind the card and fades in via group-hover.
 */
export function GlowCard({
  children,
  className,
  glow = true,
  as: Tag = "div",
  ...props
}: {
  children: React.ReactNode;
  className?: string;
  /** Disable the glow effect (still renders the card) */
  glow?: boolean;
  as?: "div" | "button" | "article";
} & React.ComponentProps<"div">) {
  return (
    <Tag className={cn("relative group", className)} {...props}>
      {glow && (
        <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-accent/0 via-accent/20 to-accent/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-sm pointer-events-none" />
      )}
      <div className="relative bg-surface-1 border border-border-subtle rounded-xl overflow-hidden transition-colors group-hover:border-border">
        {children}
      </div>
    </Tag>
  );
}
