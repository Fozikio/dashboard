// ============================================================================
// MLView — ML/Training metrics, memory stats, retrieval health
// ============================================================================

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { cortex } from "@/lib/cortex-client";
import { useHome, useCoherence } from "@/hooks/use-home";
import {
  SystemCard,
  SystemCardHeader,
  SystemCardBody,
} from "@/components/ui/SystemCard";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";

// ---- Stat block ----

function MetricBlock({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: "success" | "danger" | "warning" | "accent" | "info";
}) {
  const colorClass = {
    success: "text-success",
    danger: "text-danger",
    warning: "text-warning",
    accent: "text-accent",
    info: "text-info",
  }[color ?? "accent"];

  return (
    <div className="rounded-[3px] border border-border-subtle bg-surface-1 px-4 py-3">
      <p className="text-[0.6875rem] font-mono uppercase tracking-[0.08em] text-text-tertiary">
        {label}
      </p>
      <p className={cn("text-xl font-mono tabular-nums font-semibold mt-1", colorClass)}>
        {value}
      </p>
      {sub && <p className="text-xs text-text-tertiary mt-0.5">{sub}</p>}
    </div>
  );
}

// ---- Bar chart (horizontal) ----

function HBar({
  label,
  value,
  max,
  color = "bg-accent",
}: {
  label: string;
  value: number;
  max: number;
  color?: string;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-2 py-1">
      <span className="font-mono text-xs text-text-tertiary w-28 shrink-0 truncate">
        {label}
      </span>
      <div className="flex-1 h-3 bg-surface-3 rounded-sm overflow-hidden">
        <div
          className={cn("h-full rounded-sm transition-all", color)}
          style={{ width: `${Math.max(pct, 1)}%` }}
        />
      </div>
      <span className="font-mono text-xs text-text-secondary tabular-nums w-12 text-right shrink-0">
        {value}
      </span>
    </div>
  );
}

// ---- Main view ----

export function MLView() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["stats"],
    queryFn: () => cortex.stats(),
    refetchInterval: 60_000,
  });

  const { data: coherence, isLoading: coherenceLoading } = useCoherence();
  const { data: homeData } = useHome();

  // Memory health indicators
  const health = useMemo(() => {
    if (!stats) return null;

    const embeddingGap = stats.totalMemories - stats.withEmbeddings;
    const coveragePct = Math.round(stats.embeddingCoverage * 100);
    const retentionPct = Math.round(stats.averageRetention * 100);

    return {
      embeddingGap,
      coveragePct,
      retentionPct,
      needsAttention: embeddingGap > 50 || coveragePct < 80 || stats.dueForReview > 100,
    };
  }, [stats]);

  // Observation type breakdown from home data
  const recentObs = homeData?.recent_observations ?? [];

  const isLoading = statsLoading || coherenceLoading;

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold text-text-primary">ML & Memory</h1>
        <p className="text-xs text-text-tertiary">
          Memory graph health, embedding coverage, coherence metrics, and training data status
        </p>
      </div>

      {/* Top stats */}
      {isLoading ? (
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Shimmer key={i} className="h-20 w-full rounded-[3px]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-3">
          <MetricBlock
            label="Total Memories"
            value={stats?.totalMemories ?? 0}
            color="accent"
          />
          <MetricBlock
            label="Observations"
            value={stats?.totalObservations ?? 0}
            color="info"
          />
          <MetricBlock
            label="Concepts"
            value={stats?.totalConcepts ?? 0}
            color="info"
          />
          <MetricBlock
            label="Embedding Coverage"
            value={`${health?.coveragePct ?? 0}%`}
            sub={`${health?.embeddingGap ?? 0} unembedded`}
            color={
              (health?.coveragePct ?? 0) >= 90
                ? "success"
                : (health?.coveragePct ?? 0) >= 70
                  ? "warning"
                  : "danger"
            }
          />
          <MetricBlock
            label="Coherence"
            value={coherence?.coherence.toFixed(2) ?? "—"}
            sub={coherence?.interpretation}
            color={
              (coherence?.coherence ?? 0) >= 0.8
                ? "success"
                : (coherence?.coherence ?? 0) >= 0.6
                  ? "warning"
                  : "danger"
            }
          />
        </div>
      )}

      {/* Memory health + coherence details */}
      <div className="grid grid-cols-2 gap-3">
        <SystemCard>
          <SystemCardHeader>Memory Health</SystemCardHeader>
          <SystemCardBody>
            {!stats ? (
              <EmptyState compact heading="Loading..." />
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <HBar
                    label="With embeddings"
                    value={stats.withEmbeddings}
                    max={stats.totalMemories}
                    color="bg-success"
                  />
                  <HBar
                    label="Due for review"
                    value={stats.dueForReview}
                    max={stats.totalMemories}
                    color="bg-warning"
                  />
                  <HBar
                    label="Avg retention"
                    value={Math.round(stats.averageRetention * 100)}
                    max={100}
                    color={stats.averageRetention >= 0.7 ? "bg-success" : "bg-warning"}
                  />
                </div>

                {health?.needsAttention && (
                  <div className="rounded border border-warning/30 bg-warning/10 px-3 py-2">
                    <p className="text-xs text-warning font-medium">Attention needed</p>
                    <ul className="text-xs text-text-secondary mt-1 space-y-0.5">
                      {health.embeddingGap > 50 && (
                        <li>{health.embeddingGap} memories lack embeddings</li>
                      )}
                      {health.coveragePct < 80 && (
                        <li>Embedding coverage below 80%</li>
                      )}
                      {stats.dueForReview > 100 && (
                        <li>{stats.dueForReview} memories due for review</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </SystemCardBody>
        </SystemCard>

        <SystemCard>
          <SystemCardHeader>Coherence Details</SystemCardHeader>
          <SystemCardBody>
            {!coherence ? (
              <EmptyState compact heading="Loading..." />
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <HBar
                    label="Contradictions"
                    value={coherence.unresolved_contradictions}
                    max={Math.max(coherence.unresolved_contradictions + coherence.unresolved_tensions, 10)}
                    color="bg-danger"
                  />
                  <HBar
                    label="Tensions"
                    value={coherence.unresolved_tensions}
                    max={Math.max(coherence.unresolved_contradictions + coherence.unresolved_tensions, 10)}
                    color="bg-warning"
                  />
                </div>

                {/* Coherence interpretation */}
                <div className="rounded border border-border-subtle bg-surface-0 px-3 py-2">
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {coherence.interpretation}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono text-text-tertiary">
                  <span>
                    Score:{" "}
                    <span
                      className={cn(
                        "font-semibold",
                        coherence.coherence >= 0.8
                          ? "text-success"
                          : coherence.coherence >= 0.6
                            ? "text-warning"
                            : "text-danger"
                      )}
                    >
                      {coherence.coherence.toFixed(3)}
                    </span>
                  </span>
                  <span>Memories: {coherence.total_memories}</span>
                </div>
              </div>
            )}
          </SystemCardBody>
        </SystemCard>
      </div>

      {/* Training data status */}
      <SystemCard>
        <SystemCardHeader>Training Pipeline Status</SystemCardHeader>
        <SystemCardBody>
          <div className="space-y-3">
            <p className="text-xs text-text-secondary leading-relaxed">
              The retrieval router is trained on labeled query traces from Firestore.
              Use the Training Studio or Label Reviewer to review and label traces,
              then retrain the SetFit model.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded border border-border-subtle bg-surface-0 p-3">
                <p className="text-[0.6875rem] font-mono uppercase tracking-wider text-text-tertiary">
                  Training Studio
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  Streamlit app for reviewing labels, training SetFit models, and testing predictions
                </p>
                <p className="text-xs font-mono text-text-tertiary mt-2">
                  localhost:8501
                </p>
              </div>
              <div className="rounded border border-border-subtle bg-surface-0 p-3">
                <p className="text-[0.6875rem] font-mono uppercase tracking-wider text-text-tertiary">
                  Label Reviewer
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  Lightweight HTML tool for quick label review with keyboard shortcuts
                </p>
                <p className="text-xs font-mono text-text-tertiary mt-2">
                  tools/label-reviewer.html
                </p>
              </div>
              <div className="rounded border border-border-subtle bg-surface-0 p-3">
                <p className="text-[0.6875rem] font-mono uppercase tracking-wider text-text-tertiary">
                  Retrain Pipeline
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  CLI pipeline: export, label, synthetic data, merge, train, evaluate
                </p>
                <p className="text-xs font-mono text-text-tertiary mt-2">
                  scripts/retrain-pipeline.sh
                </p>
              </div>
            </div>

            {/* Recent observations as training signal */}
            {recentObs.length > 0 && (
              <div>
                <p className="text-[0.6875rem] font-mono uppercase tracking-wider text-text-tertiary mb-2">
                  Recent Observations (training signal)
                </p>
                <div className="space-y-1">
                  {recentObs.slice(0, 5).map((obs) => (
                    <div
                      key={obs.id}
                      className="flex items-center gap-2 text-xs"
                    >
                      {obs.salience !== undefined && (
                        <span
                          className={cn(
                            "font-mono tabular-nums shrink-0",
                            obs.salience >= 0.7
                              ? "text-success"
                              : obs.salience >= 0.4
                                ? "text-warning"
                                : "text-text-tertiary"
                          )}
                        >
                          {obs.salience.toFixed(2)}
                        </span>
                      )}
                      <span className="text-text-secondary truncate">
                        {obs.content}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SystemCardBody>
      </SystemCard>
    </div>
  );
}
