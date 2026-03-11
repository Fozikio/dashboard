// ============================================================================
// RetrievalView — Retrieval audit dashboard: routing accuracy, retry patterns
// ============================================================================

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { cortex } from "@/lib/cortex-client";
import {
  SystemCard,
  SystemCardHeader,
  SystemCardBody,
} from "@/components/ui/SystemCard";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";

// ---- Stat block ----

function StatBlock({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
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
    </div>
  );
}

// ---- Bar with label ----

function MetricBar({
  label,
  value,
  max,
  sub,
  color = "bg-accent",
}: {
  label: string;
  value: number;
  max: number;
  sub?: string;
  color?: string;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-2 py-1">
      <span className="font-mono text-xs text-text-tertiary w-32 shrink-0 truncate" title={label}>
        {label}
      </span>
      <div className="flex-1 h-3 bg-surface-3 rounded-sm overflow-hidden">
        <div
          className={cn("h-full rounded-sm transition-all", color)}
          style={{ width: `${Math.max(pct, 1)}%` }}
        />
      </div>
      <span className="font-mono text-xs text-text-secondary tabular-nums w-10 text-right shrink-0">
        {value}
      </span>
      {sub && (
        <span className="font-mono text-xs text-text-tertiary w-12 text-right shrink-0">
          {sub}
        </span>
      )}
    </div>
  );
}

// ---- Main view ----

export function RetrievalView() {
  const [days, setDays] = useState(7);

  const { data: audit, isLoading } = useQuery({
    queryKey: ["retrieval-audit", days],
    queryFn: () => cortex.retrievalAudit(days),
    refetchInterval: 120_000,
  });

  const maxToolUsage = Math.max(
    ...Object.values(audit?.tool_usage ?? { _: 1 }),
    1
  );

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">
            Retrieval Audit
          </h1>
          <p className="text-xs text-text-tertiary">
            Routing accuracy, retry patterns, heuristic rule performance
          </p>
        </div>

        {/* Period selector */}
        <div className="flex gap-1">
          {[3, 7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-mono transition-colors",
                days === d
                  ? "bg-surface-3 text-text-primary"
                  : "text-text-tertiary hover:text-text-secondary"
              )}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Shimmer key={i} className="h-20 w-full rounded-[3px]" />
          ))}
        </div>
      ) : !audit || audit.trace_count === 0 ? (
        <EmptyState compact heading="No retrieval traces found" />
      ) : (
        <>
          {/* Overview stats */}
          <div className="grid grid-cols-5 gap-3">
            <StatBlock label="Traces" value={audit.trace_count} color="accent" />
            <StatBlock label="Router Calls" value={audit.router_calls} color="info" />
            <StatBlock
              label="Retry Rate"
              value={audit.overall.retry_rate}
              color={
                parseInt(audit.overall.retry_rate) <= 10
                  ? "success"
                  : parseInt(audit.overall.retry_rate) <= 25
                    ? "warning"
                    : "danger"
              }
            />
            <StatBlock
              label="Reference Rate"
              value={audit.overall.reference_rate}
              color={
                parseInt(audit.overall.reference_rate) >= 50
                  ? "success"
                  : parseInt(audit.overall.reference_rate) >= 25
                    ? "warning"
                    : "danger"
              }
            />
            <StatBlock
              label="Direct Calls"
              value={audit.direct_calls}
              color="info"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Tool usage */}
            <SystemCard>
              <SystemCardHeader>Tool Usage</SystemCardHeader>
              <SystemCardBody>
                {Object.entries(audit.tool_usage)
                  .sort(([, a], [, b]) => b - a)
                  .map(([tool, count]) => {
                    const retries = audit.retries_by_tool[tool] ?? 0;
                    return (
                      <MetricBar
                        key={tool}
                        label={tool}
                        value={count}
                        max={maxToolUsage}
                        sub={retries > 0 ? `${retries}r` : undefined}
                        color={retries > count * 0.2 ? "bg-warning" : "bg-accent"}
                      />
                    );
                  })}
              </SystemCardBody>
            </SystemCard>

            {/* Heuristic rules */}
            <SystemCard>
              <SystemCardHeader>Heuristic Rules</SystemCardHeader>
              <SystemCardBody>
                {audit.heuristic_rules.length === 0 ? (
                  <EmptyState compact heading="No rules fired" />
                ) : (
                  <div className="space-y-2">
                    {audit.heuristic_rules
                      .sort((a, b) => b.fires - a.fires)
                      .map((rule) => (
                        <div
                          key={rule.rule}
                          className="flex items-center justify-between py-1"
                        >
                          <span className="font-mono text-xs text-text-secondary truncate max-w-48">
                            {rule.rule}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs text-text-tertiary tabular-nums">
                              {rule.fires} fires
                            </span>
                            <span
                              className={cn(
                                "font-mono text-xs tabular-nums",
                                parseInt(rule.accuracy) >= 80
                                  ? "text-success"
                                  : parseInt(rule.accuracy) >= 60
                                    ? "text-warning"
                                    : "text-danger"
                              )}
                            >
                              {rule.accuracy}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </SystemCardBody>
            </SystemCard>
          </div>

          {/* Retry flows */}
          {Object.keys(audit.retry_flows).length > 0 && (
            <SystemCard>
              <SystemCardHeader>Retry Flows</SystemCardHeader>
              <SystemCardBody>
                <div className="space-y-2">
                  {Object.entries(audit.retry_flows).map(([from, targets]) => (
                    <div key={from}>
                      {Object.entries(targets)
                        .sort(([, a], [, b]) => b - a)
                        .map(([to, count]) => (
                          <div
                            key={`${from}-${to}`}
                            className="flex items-center gap-2 text-xs font-mono py-1"
                          >
                            <span className="text-danger">{from}</span>
                            <span className="text-text-tertiary">→</span>
                            <span className="text-success">{to}</span>
                            <span className="ml-auto text-text-secondary tabular-nums">
                              {count}x
                            </span>
                          </div>
                        ))}
                    </div>
                  ))}
                </div>
              </SystemCardBody>
            </SystemCard>
          )}

          {/* ML Classifier (if data exists) */}
          {audit.ml_classifier && (
            <SystemCard>
              <SystemCardHeader>ML Classifier (SetFit)</SystemCardHeader>
              <SystemCardBody>
                <div className="space-y-3">
                  {/* ML stats */}
                  <div className="grid grid-cols-4 gap-3">
                    <div>
                      <p className="text-[0.6875rem] font-mono text-text-tertiary uppercase tracking-wider">
                        Coverage
                      </p>
                      <p className="font-mono text-sm text-text-primary">
                        {audit.ml_classifier.coverage}
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.6875rem] font-mono text-text-tertiary uppercase tracking-wider">
                        Avg Confidence
                      </p>
                      <p className="font-mono text-sm text-text-primary">
                        {audit.ml_classifier.avg_confidence}
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.6875rem] font-mono text-text-tertiary uppercase tracking-wider">
                        Agreement Rate
                      </p>
                      <p className="font-mono text-sm text-text-primary">
                        {audit.ml_classifier.agreement_rate}
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.6875rem] font-mono text-text-tertiary uppercase tracking-wider">
                        Disagree Retry
                      </p>
                      <p className="font-mono text-sm text-text-primary">
                        {audit.ml_classifier.disagree_retry_rate}
                      </p>
                    </div>
                  </div>

                  {/* Intent distribution */}
                  <div>
                    <p className="text-[0.6875rem] font-mono text-text-tertiary uppercase tracking-wider mb-2">
                      Intent Distribution
                    </p>
                    {audit.ml_classifier.intent_distribution.map((intent) => (
                      <div
                        key={intent.intent}
                        className="flex items-center justify-between py-1 text-xs font-mono"
                      >
                        <span className="text-text-secondary">
                          {intent.intent}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-text-tertiary tabular-nums">
                            {intent.count}
                          </span>
                          <span
                            className={cn(
                              "tabular-nums",
                              parseInt(intent.retry_rate) <= 10
                                ? "text-success"
                                : "text-warning"
                            )}
                          >
                            {intent.retry_rate} retry
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SystemCardBody>
            </SystemCard>
          )}
        </>
      )}
    </div>
  );
}
