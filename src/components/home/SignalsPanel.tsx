// ============================================================================
// SignalsPanel — Attention-needed section: coherence, blocked threads, signals
// ============================================================================

import { cn } from "@/lib/utils";
import { SystemCard, SystemCardHeader, SystemCardBody } from "@/components/ui/SystemCard";
import { SystemBadge } from "@/components/ui/SystemBadge";
import { Shimmer } from "@/components/ui/Shimmer";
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
  const attentionCount = blockedThreads.length + signals.length;

  if (isLoading) {
    return (
      <SystemCard>
        <SystemCardHeader>Signals</SystemCardHeader>
        <SystemCardBody>
          <div className="space-y-2">
            <Shimmer className="h-3 w-48" />
            <Shimmer className="h-3 w-36" />
          </div>
        </SystemCardBody>
      </SystemCard>
    );
  }

  return (
    <SystemCard>
      <SystemCardHeader
        action={
          attentionCount > 0 ? (
            <SystemBadge variant="danger" dot>{attentionCount} alert{attentionCount !== 1 ? "s" : ""}</SystemBadge>
          ) : (
            <SystemBadge variant="live">All clear</SystemBadge>
          )
        }
      >
        Signals
      </SystemCardHeader>
      <SystemCardBody>
        <ul className="space-y-2">
          {/* Coherence score */}
          {coherence !== undefined && (
            <li className="flex items-center gap-2 text-sm">
              <span className="text-text-tertiary shrink-0">Coherence</span>
              <span
                className={cn(
                  "font-mono tabular-nums font-medium",
                  coherenceColor(coherence.coherence)
                )}
              >
                {coherence.coherence.toFixed(2)}
              </span>
              <span
                className={cn(
                  "text-xs",
                  coherenceColor(coherence.coherence)
                )}
              >
                ({coherenceLabel(coherence.coherence)})
              </span>
              {coherence.unresolved_contradictions > 0 && (
                <SystemBadge variant="danger" className="ml-auto">
                  {coherence.unresolved_contradictions} contradiction{coherence.unresolved_contradictions !== 1 ? "s" : ""}
                </SystemBadge>
              )}
            </li>
          )}

          {/* Blocked threads */}
          {blockedThreads.map((t) => (
            <li key={t.id} className="flex items-start gap-2 text-sm">
              <SystemBadge variant="danger" className="mt-0.5 shrink-0">Blocked</SystemBadge>
              <span className="text-text-secondary">{t.title}</span>
            </li>
          ))}

          {/* Signals from home data */}
          {signals.map((s) => (
            <li key={s.id} className="flex items-start gap-2 text-sm">
              <SystemBadge variant="warn" className="mt-0.5 shrink-0">{s.type}</SystemBadge>
              <span className="text-text-secondary">{s.description}</span>
            </li>
          ))}

          {/* All clear state */}
          {coherence === undefined && blockedThreads.length === 0 && signals.length === 0 && (
            <li className="text-sm text-text-tertiary">No signals to report.</li>
          )}
        </ul>
      </SystemCardBody>
    </SystemCard>
  );
}
