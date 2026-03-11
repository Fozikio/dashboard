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
import { useMemo } from "react";
import { DotMatrix, barChart, areaChart, compose, backgroundTexture, region } from "@/components/dot-matrix";
import type { ValueFunction } from "@/components/dot-matrix";
import { useVitals } from "@/hooks/use-vitals";
import type { ThreadKind, ThreadStatus } from "@/types";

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
  const { data: vitalsData } = useVitals();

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

  // ---- Vitals dot-matrix: bar chart of vitals + activity area ----
  const vitalsValueFn: ValueFunction = useMemo(() => {
    const dims = [
      { key: "curiosity", inverted: false },
      { key: "connection", inverted: false },
      { key: "confidence", inverted: false },
      { key: "creative_energy", inverted: false },
      { key: "frustration", inverted: true },
    ] as const;

    const values = dims.map((d) => {
      const raw = vitalsData?.vitals[d.key]?.value ?? 0;
      return d.inverted ? 1 - raw : raw;
    });

    // Left 40%: vitals bar chart
    const vitalsChart = region(barChart(values, 0.06), 0, 0, 0.4, 1);

    // Right 55%: activity area chart
    const activityChart = region(
      areaChart(dailyActivity, true),
      0.45, 0.1, 1, 0.9
    );

    return compose(backgroundTexture(0.04), vitalsChart, activityChart);
  }, [vitalsData, dailyActivity]);

  const vitalLabels = ["CUR", "CON", "CNF", "CRE", "FRU"];
  const vitalValues = [
    vitalsData?.vitals.curiosity?.value,
    vitalsData?.vitals.connection?.value,
    vitalsData?.vitals.confidence?.value,
    vitalsData?.vitals.creative_energy?.value,
    vitalsData?.vitals.frustration?.value,
  ];

  return (
    <div className="flex flex-col gap-3 h-full overflow-y-auto">
      {/* ── Row 1: Board pipeline summary ── */}
      <div className="flex items-center gap-3 font-mono text-xs">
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
      </div>

      {/* ── Row 2: Active work (WIP + Ready) — only when board has items ── */}
      {(wipItems.length > 0 || readyItems.length > 0) && (
        <div className="grid grid-cols-2 gap-3">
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
        </div>
      )}

      {/* ── Row 3: Vitals + Activity dot-matrix (when connected) ── */}
      {vitalsData && (
        <div className="relative rounded-[3px] border border-border-subtle bg-surface-1 overflow-hidden">
          <DotMatrix
            value={vitalsValueFn}
            spacing={5}
            maxRadius={2.5}
            minRadius={0.3}
            color="warm"
            opacity={0.85}
            animation="pulse"
            animationSpeed={2.5}
            className="w-full"
            height={120}
          />
          {/* Vitals labels (left 40%) */}
          <div className="absolute left-0 bottom-0 w-[40%] flex items-end justify-around px-2 pb-1.5 pointer-events-none">
            {vitalLabels.map((label, i) => (
              <span key={label} className="font-mono text-[9px] text-text-tertiary tabular-nums text-center">
                {label}
                <br />
                <span className="text-text-secondary">{(vitalValues[i] ?? 0).toFixed(1)}</span>
              </span>
            ))}
          </div>
          {/* Activity label (right side) */}
          <div className="absolute right-2 top-1.5 pointer-events-none">
            <span className="font-mono text-[9px] text-text-tertiary uppercase tracking-wider">
              14d Activity
            </span>
          </div>
        </div>
      )}

      {/* ── Row 4: Session stats strip ── */}
      {opsEntries.length > 0 && (
        <div className="flex items-center gap-4 font-mono text-xs text-text-tertiary px-1">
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
        </div>
      )}

      {/* ── Row 5: Recent Ops + Open Threads ── */}
      <div className="grid grid-cols-2 gap-3">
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
      </div>

      {/* ── Row 6: Signals ── */}
      <SignalsPanel
        coherence={coherenceData}
        homeData={homeData}
        isLoading={homeLoading || coherenceLoading}
      />
    </div>
  );
}
