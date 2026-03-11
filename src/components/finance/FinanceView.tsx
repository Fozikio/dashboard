// ============================================================================
// FinanceView — Cost tracking, revenue events, agent spend, profit/loss
// ============================================================================

import { useMemo } from "react";
import { cn, timeAgo } from "@/lib/utils";
import { useCosts, useRevenue, useSessions } from "@/hooks/use-telemetry";
import {
  SystemCard,
  SystemCardHeader,
  SystemCardBody,
} from "@/components/ui/SystemCard";
import { Shimmer } from "@/components/ui/Shimmer";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DailyCost, RevenueEvent } from "@/types";

// ---- Helpers ----

function usd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function parseTs(ts: unknown): number {
  if (typeof ts === "string") return new Date(ts).getTime();
  if (ts && typeof ts === "object" && "_seconds" in ts) {
    return (ts as { _seconds: number })._seconds * 1000;
  }
  return Date.now();
}

// ---- Stat card ----

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: "success" | "danger" | "warning" | "accent";
}) {
  const colorClass = {
    success: "text-success",
    danger: "text-danger",
    warning: "text-warning",
    accent: "text-accent",
  }[color ?? "accent"];

  return (
    <div className="rounded-[3px] border border-border-subtle bg-surface-1 px-4 py-3">
      <p className="text-[0.6875rem] font-mono uppercase tracking-[0.08em] text-text-tertiary">
        {label}
      </p>
      <p className={cn("text-xl font-mono tabular-nums font-semibold mt-1", colorClass)}>
        {value}
      </p>
      {sub && (
        <p className="text-xs text-text-tertiary mt-0.5">{sub}</p>
      )}
    </div>
  );
}

// ---- Cost bar ----

function CostBar({ cost, maxCost }: { cost: DailyCost; maxCost: number }) {
  const pct = maxCost > 0 ? (cost.total_usd / maxCost) * 100 : 0;
  const agents = Object.entries(cost.by_agent ?? {}).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="font-mono text-xs text-text-tertiary tabular-nums w-20 shrink-0">
        {cost.date}
      </span>
      <div className="flex-1 h-4 bg-surface-3 rounded-sm overflow-hidden relative">
        <div
          className={cn(
            "h-full rounded-sm transition-all",
            cost.errors_count > 0 ? "bg-warning" : "bg-accent"
          )}
          style={{ width: `${Math.max(pct, 1)}%` }}
        />
      </div>
      <span className="font-mono text-xs text-text-secondary tabular-nums w-16 text-right shrink-0">
        {usd(cost.total_usd)}
      </span>
      <span className="font-mono text-xs text-text-tertiary tabular-nums w-8 text-right shrink-0">
        {cost.sessions_count}s
      </span>
      {agents.length > 0 && (
        <span className="text-xs text-text-tertiary truncate max-w-32" title={agents.map(([a]) => a).join(", ")}>
          {agents[0][0]}
          {agents.length > 1 && ` +${agents.length - 1}`}
        </span>
      )}
    </div>
  );
}

// ---- Revenue event row ----

function RevenueRow({ event }: { event: RevenueEvent }) {
  const typeColors: Record<string, string> = {
    bounty_paid: "text-success bg-success/15",
    sale: "text-success bg-success/15",
    bounty_submitted: "text-warning bg-warning/15",
    bounty_found: "text-info bg-info/15",
    trade_executed: "text-accent bg-accent-soft",
    content_published: "text-text-secondary bg-surface-3",
    other: "text-text-tertiary bg-surface-3",
  };

  return (
    <div className="flex items-center gap-3 py-2 border-b border-border-subtle last:border-0">
      <span
        className={cn(
          "shrink-0 rounded px-1.5 py-0.5 text-xs font-mono",
          typeColors[event.type] ?? typeColors.other
        )}
      >
        {event.type.replace(/_/g, " ")}
      </span>
      <span className="flex-1 text-xs text-text-secondary truncate">
        {event.description || event.agent}
      </span>
      {event.amount_usd > 0 && (
        <span className="font-mono text-xs text-success tabular-nums shrink-0">
          +{usd(event.amount_usd)}
        </span>
      )}
      <span className="font-mono text-xs text-text-tertiary tabular-nums shrink-0">
        {timeAgo(event.timestamp as string)}
      </span>
    </div>
  );
}

// ---- Main view ----

export function FinanceView() {
  const { data: costs, isLoading: costsLoading } = useCosts(30);
  const { data: revenue, isLoading: revenueLoading } = useRevenue(50);
  const { data: sessions } = useSessions(100);

  // Aggregate stats
  const stats = useMemo(() => {
    const costList = costs ?? [];
    const revList = revenue ?? [];
    const sessionList = sessions ?? [];

    const totalSpend = costList.reduce((sum, c) => sum + c.total_usd, 0);
    const totalRevenue = revList.reduce((sum, r) => sum + r.amount_usd, 0);
    const totalSessions = costList.reduce((sum, c) => sum + c.sessions_count, 0);
    const totalErrors = costList.reduce((sum, c) => sum + c.errors_count, 0);
    const avgCostPerSession = totalSessions > 0 ? totalSpend / totalSessions : 0;

    // By-model breakdown across all days
    const byModel: Record<string, number> = {};
    for (const c of costList) {
      for (const [model, cost] of Object.entries(c.by_model ?? {})) {
        byModel[model] = (byModel[model] ?? 0) + cost;
      }
    }

    // By-agent breakdown
    const byAgent: Record<string, number> = {};
    for (const c of costList) {
      for (const [agent, cost] of Object.entries(c.by_agent ?? {})) {
        byAgent[agent] = (byAgent[agent] ?? 0) + cost;
      }
    }

    // Success rate
    const successCount = sessionList.filter((s) => s.outcome === "success").length;
    const successRate = sessionList.length > 0 ? successCount / sessionList.length : 1;

    return {
      totalSpend,
      totalRevenue,
      netPnl: totalRevenue - totalSpend,
      totalSessions,
      totalErrors,
      avgCostPerSession,
      byModel: Object.entries(byModel).sort((a, b) => b[1] - a[1]),
      byAgent: Object.entries(byAgent).sort((a, b) => b[1] - a[1]),
      successRate,
    };
  }, [costs, revenue, sessions]);

  const maxDailyCost = useMemo(
    () => Math.max(...(costs ?? []).map((c) => c.total_usd), 0.01),
    [costs]
  );

  const isLoading = costsLoading || revenueLoading;

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Finance</h1>
        <p className="text-xs text-text-tertiary">
          Cost tracking, revenue events, and agent economics — last 30 days
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-5 gap-3">
        <StatCard
          label="Total Spend"
          value={usd(stats.totalSpend)}
          sub={`${stats.totalSessions} sessions`}
          color="danger"
        />
        <StatCard
          label="Total Revenue"
          value={usd(stats.totalRevenue)}
          color="success"
        />
        <StatCard
          label="Net P&L"
          value={usd(stats.netPnl)}
          color={stats.netPnl >= 0 ? "success" : "danger"}
        />
        <StatCard
          label="Avg/Session"
          value={usd(stats.avgCostPerSession)}
          color="warning"
        />
        <StatCard
          label="Success Rate"
          value={`${Math.round(stats.successRate * 100)}%`}
          sub={`${stats.totalErrors} errors`}
          color={stats.successRate >= 0.9 ? "success" : "warning"}
        />
      </div>

      {/* Cost by model + agent breakdown */}
      <div className="grid grid-cols-2 gap-3">
        <SystemCard>
          <SystemCardHeader>Spend by Model</SystemCardHeader>
          <SystemCardBody>
            {stats.byModel.length === 0 ? (
              <EmptyState compact heading="No model data" />
            ) : (
              <div className="space-y-1.5">
                {stats.byModel.map(([model, cost]) => (
                  <div key={model} className="flex items-center justify-between">
                    <span className="text-xs font-mono text-text-secondary truncate">
                      {model}
                    </span>
                    <span className="text-xs font-mono text-text-primary tabular-nums">
                      {usd(cost)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SystemCardBody>
        </SystemCard>

        <SystemCard>
          <SystemCardHeader>Spend by Agent</SystemCardHeader>
          <SystemCardBody>
            {stats.byAgent.length === 0 ? (
              <EmptyState compact heading="No agent data" />
            ) : (
              <div className="space-y-1.5">
                {stats.byAgent.slice(0, 8).map(([agent, cost]) => (
                  <div key={agent} className="flex items-center justify-between">
                    <span className="text-xs font-mono text-text-secondary truncate">
                      {agent}
                    </span>
                    <span className="text-xs font-mono text-text-primary tabular-nums">
                      {usd(cost)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SystemCardBody>
        </SystemCard>
      </div>

      {/* Daily cost chart */}
      <SystemCard>
        <SystemCardHeader>Daily Costs</SystemCardHeader>
        <SystemCardBody>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Shimmer key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : !costs || costs.length === 0 ? (
            <EmptyState compact heading="No cost data yet" />
          ) : (
            <div className="space-y-0.5">
              {costs.slice(0, 14).map((cost) => (
                <CostBar key={cost.id} cost={cost} maxCost={maxDailyCost} />
              ))}
            </div>
          )}
        </SystemCardBody>
      </SystemCard>

      {/* Revenue events */}
      <SystemCard>
        <SystemCardHeader>Revenue Events</SystemCardHeader>
        <SystemCardBody>
          {revenueLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }, (_, i) => (
                <Shimmer key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : !revenue || revenue.length === 0 ? (
            <EmptyState compact heading="No revenue events recorded" />
          ) : (
            <div>
              {revenue.slice(0, 20).map((event) => (
                <RevenueRow key={event.id} event={event} />
              ))}
            </div>
          )}
        </SystemCardBody>
      </SystemCard>
    </div>
  );
}
