// ============================================================================
// HomeView — Mission control: board status, active work, cortex signals
// ============================================================================

import { useQuery } from "@tanstack/react-query";
import { fetchBoardItems } from "@/lib/github-client";
import { useHome, useCoherence } from "@/hooks/use-home";
import { useOps } from "@/hooks/use-ops";
import { cn, timeAgo, truncate } from "@/lib/utils";
import { WipCard } from "./WipCard";
import { SignalsPanel } from "./SignalsPanel";
import { SystemCard, SystemCardHeader, SystemCardBody } from "@/components/ui/SystemCard";
import { SystemBadge } from "@/components/ui/SystemBadge";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";
import { useMemo, Suspense, lazy } from "react";
import { motion } from "framer-motion";
import type { ThreadKind, ThreadStatus } from "@/types";

// Async-load the WebGL viz — ~600KB Three.js chunk only loads when needed
const CortexViz = lazy(() =>
  import("@/components/cortex-viz/CortexViz").then((m) => ({ default: m.CortexViz }))
);

// ---- Constants ----

const KIND_COLORS: Record<ThreadKind, string> = {
  work: "text-info border-info/40",
  exploration: "text-accent border-accent/40",
  creative: "text-warning border-warning/40",
  revenue: "text-success border-success/40",
  meta: "text-text-tertiary border-border",
};

const STATUS_DOT: Record<ThreadStatus, string> = {
  open: "bg-text-tertiary",
  active: "bg-success",
  blocked: "bg-danger",
  parked: "bg-warning",
  resolved: "bg-text-tertiary",
};

const BOARD_COLUMNS = ["Backlog", "Ready", "In Progress", "Done"] as const;

function toColumn(status: string): string {
  const s = status.toLowerCase();
  if (s === "backlog" || s === "no status") return "Backlog";
  if (s === "ready" || s === "todo") return "Ready";
  if (s === "in progress" || s === "in-progress") return "In Progress";
  if (s === "done" || s === "closed" || s === "complete" || s === "completed") return "Done";
  return "Backlog";
}

// ---- Skeletons ----

function SectionSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-1">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Shimmer className="h-3 w-14" />
          <Shimmer className="h-3 flex-1" style={{ maxWidth: `${85 - i * 12}%` }} />
        </div>
      ))}
    </div>
  );
}

// ---- Main ----

export function HomeView() {
  const { data: homeData, isLoading: homeLoading } = useHome();
  const { data: coherenceData, isLoading: coherenceLoading } = useCoherence();
  const { data: boardItems, isLoading: boardLoading } = useQuery({
    queryKey: ["board"],
    queryFn: fetchBoardItems,
    refetchInterval: 60_000,
  });

  // Ops data for the activity chart
  const { data: opsData } = useOps({ status: "any" as never, limit: 100 });
  const opsEntries = opsData?.entries ?? [];

  // ---- Board data ----
  const allItems = boardItems ?? [];
  const columnCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const col of BOARD_COLUMNS) counts[col] = 0;
    for (const item of allItems) {
      const col = toColumn(item.status);
      counts[col] = (counts[col] ?? 0) + 1;
    }
    return counts;
  }, [allItems]);

  const wipItems = allItems.filter((i) => toColumn(i.status) === "In Progress");
  const readyItems = allItems.filter((i) => toColumn(i.status) === "Ready");

  // ---- Cortex data ----
  const recentOps = (homeData?.recent_observations ?? [])
    .filter((obs) => obs.content && obs.content !== "undefined")
    .slice(0, 5);
  const openThreads =
    homeData?.threads
      .filter((t) => t.status === "open" || t.status === "active")
      .slice(0, 5) ?? [];

  // ---- Ops activity by day (last 14 days) for area chart ----
  const dailyActivity = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of opsEntries) {
      const day = entry.created_at.split("T")[0];
      if (day) counts.set(day, (counts.get(day) ?? 0) + 1);
    }
    const days: number[] = [];
    const today = new Date();
    let max = 1;
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      const count = counts.get(key) ?? 0;
      if (count > max) max = count;
      days.push(count);
    }
    return days.map((c) => c / max);
  }, [opsEntries]);

  // ---- Session type breakdown ----
  const sessionBreakdown = useMemo(() => {
    const cron = opsEntries.filter((e) => e.session_type === "cron").length;
    const interactive = opsEntries.filter((e) => e.session_type === "interactive").length;
    const total = cron + interactive || 1;
    return { cron, interactive, cronRatio: cron / total, interactiveRatio: interactive / total };
  }, [opsEntries]);

  // ---- Cortex state for the viz ----
  const coherenceScore = coherenceData?.coherence ?? 0;
  const activityLevel = useMemo(() => {
    if (dailyActivity.length === 0) return 0;
    const recent = dailyActivity.slice(-3);
    return recent.reduce((a, b) => a + b, 0) / recent.length;
  }, [dailyActivity]);

  // ---- Framer Motion stagger container ----
  const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.07 } },
  };
  const fadeUp = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] } },
  };

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-3 h-full overflow-y-auto"
    >
      {/* ── Row 1: Board pipeline summary ── */}
      <motion.div variants={fadeUp} className="flex items-center gap-3 font-mono text-xs">
        <span className="text-text-tertiary uppercase tracking-wider">Board</span>
        {boardLoading ? (
          <Shimmer className="h-4 w-48" />
        ) : (
          BOARD_COLUMNS.map((col, i) => (
            <span key={col} className="flex items-center gap-1.5">
              <SystemBadge
                variant={
                  col === "In Progress" ? "warn"
                  : col === "Done" ? "live"
                  : col === "Ready" ? "ready"
                  : "default"
                }
              >
                {columnCounts[col]} {col.toLowerCase()}
              </SystemBadge>
              {i < BOARD_COLUMNS.length - 1 && (
                <span className="text-text-tertiary">→</span>
              )}
            </span>
          ))
        )}
      </motion.div>

      {/* ── Row 2: Active work (WIP + Ready) — only when board has items ── */}
      {(wipItems.length > 0 || readyItems.length > 0) && (
        <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3">
          <SystemCard>
            <SystemCardHeader
              action={wipItems.length > 0 ? <SystemBadge variant="warn">{wipItems.length}</SystemBadge> : undefined}
            >
              In Progress
            </SystemCardHeader>
            <SystemCardBody>
              {wipItems.length === 0 ? (
                <EmptyState compact heading="Nothing in progress" />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {wipItems.map((item) => <WipCard key={item.id} item={item} />)}
                </div>
              )}
            </SystemCardBody>
          </SystemCard>
          <SystemCard>
            <SystemCardHeader
              action={readyItems.length > 0 ? <SystemBadge variant="ready">{readyItems.length}</SystemBadge> : undefined}
            >
              Up Next
            </SystemCardHeader>
            <SystemCardBody>
              {readyItems.length === 0 ? (
                <EmptyState compact heading="Nothing queued" />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {readyItems.slice(0, 6).map((item) => <WipCard key={item.id} item={item} />)}
                </div>
              )}
            </SystemCardBody>
          </SystemCard>
        </motion.div>
      )}

      {/* ── Row 3: Cortex pulse — living system visualization ── */}
      <motion.div variants={fadeUp} className="relative rounded-md border border-border-subtle overflow-hidden bg-[oklch(0.10_0.01_240)]">
        <Suspense
          fallback={
            <div className="h-[88px] w-full flex items-center justify-center">
              <span className="font-mono text-[10px] text-text-tertiary animate-pulse">cortex loading...</span>
            </div>
          }
        >
          <CortexViz
            coherence={coherenceScore}
            activity={activityLevel}
            memoryCount={homeData?.memory_count ?? 0}
            height={88}
            className="w-full"
          />
        </Suspense>
        {/* Cortex status overlay — minimal, bottom edge */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-3 py-1.5 pointer-events-none bg-gradient-to-t from-[oklch(0.10_0.01_240)] to-transparent">
          <span className="font-mono text-[10px] text-text-tertiary flex items-center gap-1.5">
            <span className={cn(
              "inline-block w-1.5 h-1.5 rounded-full",
              coherenceScore > 0.8 ? "bg-success" : coherenceScore >= 0.6 ? "bg-warning" : coherenceScore > 0 ? "bg-danger" : "bg-text-tertiary"
            )} />
            {coherenceScore > 0 ? `${(coherenceScore * 100).toFixed(0)}% coherent` : "connecting..."}
          </span>
          <span className="font-mono text-[10px] text-text-tertiary">
            {homeData?.memory_count ? `${homeData.memory_count} memories` : ""}
          </span>
        </div>
      </motion.div>

      {/* ── Row 4: Session stats strip ── */}
      {opsEntries.length > 0 && (
        <motion.div variants={fadeUp} className="flex items-center gap-4 font-mono text-xs text-text-tertiary px-1">
          <span>
            <span className="text-text-secondary">{opsEntries.length}</span> ops entries
          </span>
          <span className="text-border">|</span>
          <span>
            <span className="text-text-secondary">{sessionBreakdown.interactive}</span> interactive
          </span>
          <span>
            <span className="text-text-secondary">{sessionBreakdown.cron}</span> cron
          </span>
          {homeData && (
            <>
              <span className="text-border">|</span>
              <span>
                <span className="text-text-secondary">{homeData.memory_count}</span> memories
              </span>
            </>
          )}
          {coherenceData && (
            <span>
              coherence{" "}
              <span className={cn(
                "font-medium",
                coherenceData.coherence > 0.8 ? "text-success" : coherenceData.coherence >= 0.6 ? "text-warning" : "text-danger"
              )}>
                {coherenceData.coherence.toFixed(2)}
              </span>
            </span>
          )}
        </motion.div>
      )}

      {/* ── Row 5: Recent Ops + Open Threads ── */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3">
        <SystemCard>
          <SystemCardHeader>Recent Ops</SystemCardHeader>
          <SystemCardBody>
            {homeLoading ? (
              <SectionSkeleton rows={4} />
            ) : recentOps.length === 0 ? (
              <EmptyState compact heading="No recent observations" />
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
          </SystemCardBody>
        </SystemCard>

        <SystemCard>
          <SystemCardHeader
            action={
              openThreads.length > 0 ? (
                <SystemBadge>{openThreads.length}</SystemBadge>
              ) : undefined
            }
          >
            Open Threads
          </SystemCardHeader>
          <SystemCardBody>
            {homeLoading ? (
              <SectionSkeleton rows={4} />
            ) : openThreads.length === 0 ? (
              <EmptyState compact heading="No open threads" />
            ) : (
              <ul className="space-y-2">
                {openThreads.map((t) => (
                  <li key={t.id} className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        "shrink-0 w-1.5 h-1.5 rounded-full",
                        STATUS_DOT[t.status]
                      )}
                      title={t.status}
                    />
                    <span className="text-sm text-text-secondary truncate flex-1 min-w-0">
                      {t.title}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 text-xs px-1.5 py-0 border rounded-[2px] font-mono uppercase tracking-wider",
                        KIND_COLORS[t.kind]
                      )}
                    >
                      {t.kind}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SystemCardBody>
        </SystemCard>
      </motion.div>

      {/* ── Row 6: Signals ── */}
      <motion.div variants={fadeUp}>
        <SignalsPanel
          coherence={coherenceData}
          homeData={homeData}
          isLoading={homeLoading || coherenceLoading}
        />
      </motion.div>
    </motion.div>
  );
}
