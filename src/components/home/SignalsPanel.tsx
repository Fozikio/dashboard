// ============================================================================
// SignalsPanel — Attention-needed section: coherence, blocked threads, signals
// ============================================================================

import { cn } from "@/lib/utils";
import type { CoherenceData, HomeData, Thread } from "@/types";

interface SignalsPanelProps {
  coherence: CoherenceData | undefined;
  homeData: HomeData | undefined;
  isLoading: boolean;
}

function coherenceColor(score: number): string {
  if (score > 0.8) return "text-success";
  if (score >= 0.6) return "text-warning";
  return "text-danger";
}

function coherenceLabel(score: number): string {
  if (score > 0.8) return "good";
  if (score >= 0.6) return "fair";
  return "low";
}

export function SignalsPanel({ coherence, homeData, isLoading }: SignalsPanelProps) {
  const blockedThreads = homeData?.threads.filter(
    (t): t is Pick<Thread, "id" | "title" | "status" | "kind" | "priority" | "next_step"> =>
      t.status === "blocked"
  ) ?? [];

  const signals = homeData?.signals ?? [];

  const hasItems =
    coherence !== undefined || blockedThreads.length > 0 || signals.length > 0;

  if (isLoading) {
    return (
      <div className="bg-surface-1 rounded-lg p-4">
        <h2 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-3">
          Signals
        </h2>
        <p className="text-xs text-text-tertiary">Loading...</p>
      </div>
    );
  }

  if (!hasItems) {
    return (
      <div className="bg-surface-1 rounded-lg p-4">
        <h2 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-3">
          Signals
        </h2>
        <p className="text-xs text-text-tertiary">All clear.</p>
      </div>
    );
  }

  return (
    <div className="bg-surface-1 rounded-lg p-4">
      <h2 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-3">
        Signals / Attention Needed
      </h2>

      <ul className="space-y-2">
        {/* Coherence score */}
        {coherence !== undefined && (
          <li className="flex items-center gap-2 text-sm">
            <span className="text-text-tertiary shrink-0">Coherence</span>
            <span
              className={cn(
                "font-mono tabular-nums font-medium",
                coherenceColor(coherence.coherence_score)
              )}
            >
              {coherence.coherence_score.toFixed(2)}
            </span>
            <span
              className={cn(
                "text-xs",
                coherenceColor(coherence.coherence_score)
              )}
            >
              ({coherenceLabel(coherence.coherence_score)})
            </span>
            {coherence.contradictions > 0 && (
              <span className="text-xs text-danger ml-auto">
                {coherence.contradictions} contradiction
                {coherence.contradictions !== 1 ? "s" : ""}
              </span>
            )}
          </li>
        )}

        {/* Blocked threads */}
        {blockedThreads.map((t) => (
          <li key={t.id} className="flex items-start gap-2 text-sm">
            <span className="shrink-0 text-danger text-xs mt-0.5">BLOCKED</span>
            <span className="text-text-secondary">{t.title}</span>
          </li>
        ))}

        {/* Signals from home data */}
        {signals.map((s) => (
          <li key={s.id} className="flex items-start gap-2 text-sm">
            <span className="shrink-0 text-warning text-xs mt-0.5">SIGNAL</span>
            <span className="text-text-secondary">{s.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
