// ============================================================================
// HomeView — 3-second state check: WIP, recent ops, open threads, signals
// ============================================================================

import { useQuery } from "@tanstack/react-query";
import { fetchBoardItems } from "@/lib/github-client";
import { useHome, useCoherence } from "@/hooks/use-home";
import { cn, timeAgo, truncate } from "@/lib/utils";
import { WipCard } from "./WipCard";
import { SignalsPanel } from "./SignalsPanel";
import type { ThreadKind, ThreadStatus } from "@/types";

// ---- Thread kind badge colors ----

const KIND_COLORS: Record<ThreadKind, string> = {
  work: "text-info border-info",
  exploration: "text-accent border-accent",
  creative: "text-warning border-warning",
  revenue: "text-success border-success",
  meta: "text-text-tertiary border-border",
};

const STATUS_DOT: Record<ThreadStatus, string> = {
  open: "bg-text-tertiary",
  active: "bg-success",
  blocked: "bg-danger",
  parked: "bg-warning",
  resolved: "bg-text-tertiary",
};

// ---- Section card wrapper ----

function SectionCard({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("bg-surface-1 rounded-lg p-4", className)}>
      <h2 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-3">
        {title}
      </h2>
      {children}
    </div>
  );
}

// ---- Main component ----

export function HomeView() {
  const { data: homeData, isLoading: homeLoading } = useHome();
  const { data: coherenceData, isLoading: coherenceLoading } = useCoherence();

  const { data: boardItems } = useQuery({
    queryKey: ["board"],
    queryFn: fetchBoardItems,
    refetchInterval: 60_000,
  });

  const wipItems = boardItems?.filter((i) => i.status === "In Progress") ?? [];

  const recentOps = homeData?.recent_observations.slice(0, 5) ?? [];

  const openThreads =
    homeData?.threads
      .filter((t) => t.status === "open" || t.status === "active")
      .slice(0, 5) ?? [];

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* WIP Items */}
      <SectionCard title="In Progress">
        {wipItems.length === 0 ? (
          <p className="text-xs text-text-tertiary">
            {boardItems === undefined ? "Loading board..." : "No items in progress."}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {wipItems.map((item) => (
              <WipCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </SectionCard>

      {/* Middle row: Recent Ops + Open Threads */}
      <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
        {/* Recent Ops */}
        <SectionCard title="Recent Ops">
          {homeLoading ? (
            <p className="text-xs text-text-tertiary">Loading...</p>
          ) : recentOps.length === 0 ? (
            <p className="text-xs text-text-tertiary">No recent observations.</p>
          ) : (
            <ul className="space-y-2">
              {recentOps.map((obs) => (
                <li key={obs.id} className="flex items-start gap-2 min-w-0">
                  <span className="font-mono text-xs text-text-tertiary tabular-nums shrink-0 mt-0.5">
                    {timeAgo(obs.created_at)}
                  </span>
                  <p className="text-sm text-text-secondary leading-snug truncate">
                    {truncate(obs.content, 80)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        {/* Open Threads */}
        <SectionCard title="Open Threads">
          {homeLoading ? (
            <p className="text-xs text-text-tertiary">Loading...</p>
          ) : openThreads.length === 0 ? (
            <p className="text-xs text-text-tertiary">No open threads.</p>
          ) : (
            <ul className="space-y-2">
              {openThreads.map((t) => (
                <li key={t.id} className="flex items-center gap-2 min-w-0">
                  {/* Status dot */}
                  <span
                    className={cn(
                      "shrink-0 w-1.5 h-1.5 rounded-full",
                      STATUS_DOT[t.status]
                    )}
                    title={t.status}
                  />
                  {/* Title */}
                  <span className="text-sm text-text-secondary truncate flex-1 min-w-0">
                    {t.title}
                  </span>
                  {/* Kind badge */}
                  <span
                    className={cn(
                      "shrink-0 text-xs px-1.5 py-0 border rounded-full font-mono",
                      KIND_COLORS[t.kind]
                    )}
                  >
                    {t.kind}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* Signals */}
      <SignalsPanel
        coherence={coherenceData}
        homeData={homeData}
        isLoading={homeLoading || coherenceLoading}
      />
    </div>
  );
}
