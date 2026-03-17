import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cortex, timeAgo, truncate } from "@/lib/cortex.ts";
import type { Vital, StatsData, CoherenceData, HomeData, RetentionBucket } from "@/lib/cortex.ts";
import { useStore } from "@/lib/store.ts";

// ============================================================================
// Dashboard header — connection status + title
// ============================================================================

function DashboardHeader() {
  const connected = useStore((s) => s.connected);
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${connected ? "bg-success" : "bg-danger"}`}
          title={connected ? "Connected" : "Disconnected"} />
        <h1 className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">Cortex Dashboard</h1>
      </div>
    </div>
  );
}

// ============================================================================
// Stats strip — compact key metrics
// ============================================================================

function StatsStrip({ stats, coherence, home }: { stats?: StatsData; coherence?: CoherenceData; home?: HomeData }) {
  // Use v2 threads for accurate count
  const { data: threadsData } = useQuery({
    queryKey: ["v2-threads"],
    queryFn: cortex.threads,
    refetchInterval: 15_000,
  });
  const threadCount = threadsData?.count ?? threadsData?.threads?.length ?? "—";

  const items: Array<{ label: string; value: string | number; sub?: string; color?: string }> = [
    { label: "Memories", value: stats?.totalMemories?.toLocaleString() ?? "—", sub: `${stats?.totalConcepts ?? 0} concepts` },
    { label: "Observations", value: stats?.totalObservations?.toLocaleString() ?? "—", sub: `${stats?.withEmbeddings ?? 0} embedded` },
    { label: "Retention", value: stats ? `${Math.round(stats.averageRetention * 100)}%` : "—",
      sub: stats?.dueForReview ? `${stats.dueForReview} due for review` : "none due",
      color: (stats?.dueForReview ?? 0) > 0 ? "text-warning" : undefined },
    { label: "Coherence", value: coherence ? `${Math.round(coherence.coherence * 100)}%` : "—",
      sub: coherence ? `${coherence.unresolved_contradictions} contradictions` : undefined,
      color: coherence && coherence.coherence < 0.7 ? "text-warning" : "text-success" },
    { label: "Threads", value: threadCount, sub: `${home?.signals?.length ?? 0} signals` },
    { label: "Vitals", value: home?.vitals?.length ?? "—",
      sub: home?.vitals ? home.vitals.filter((v) => v.value < 0.3).length > 0 ? "low vitals detected" : "all healthy" : undefined,
      color: home?.vitals?.some((v) => v.dimension !== "frustration" && v.value < 0.3) ? "text-warning" : undefined },
  ];

  return (
    <div className="grid grid-cols-6 gap-2">
      {items.map((item) => (
        <div key={item.label} className="bg-surface-1 border border-border-subtle rounded px-3 py-2 hover:border-border transition-colors group">
          <div className="text-[9px] font-mono uppercase tracking-widest text-text-tertiary">{item.label}</div>
          <div className={`text-xl font-mono tabular-nums leading-tight mt-0.5 ${item.color ?? "text-text-primary"}`}>{item.value}</div>
          {item.sub && <div className="text-[9px] font-mono text-text-tertiary mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">{item.sub}</div>}
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Vitals
// ============================================================================

function VitalsPanel({ vitals }: { vitals?: Vital[] }) {
  if (!vitals?.length) return <Skeleton title="Vitals" rows={6} />;
  return (
    <Panel title="Vitals" badge={`${vitals.length}`}>
      <div className="space-y-2.5 px-4 pb-3">
        {vitals.map((v) => {
          const pct = Math.round(v.value * 100);
          const diff = v.value - v.baseline;
          const isFrust = v.dimension === "frustration";
          const bar = isFrust
            ? v.value > 0.5 ? "bg-danger" : v.value > 0.3 ? "bg-warning" : "bg-success"
            : v.value > 0.6 ? "bg-success" : v.value > 0.3 ? "bg-warning" : "bg-danger";
          return (
            <div key={v.dimension} className="group cursor-default">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[11px] font-mono text-text-secondary capitalize">{v.dimension.replace(/_/g, " ")}</span>
                <div className="flex items-center gap-1.5">
                  {diff !== 0 && <span className={`text-[9px] font-mono tabular-nums ${(isFrust ? diff < 0 : diff > 0) ? "text-success" : "text-danger"}`}>{diff > 0 ? "+" : ""}{(diff * 100).toFixed(0)}</span>}
                  <span className="text-[11px] font-mono text-text-primary tabular-nums font-medium">{pct}</span>
                </div>
              </div>
              <div className="h-1.5 bg-surface-0 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${bar}`} style={{ width: `${pct}%` }} />
              </div>
              {v.note && <div className="max-h-0 group-hover:max-h-20 overflow-hidden transition-all duration-200"><p className="text-[10px] text-text-tertiary mt-1 leading-relaxed">{truncate(v.note, 160)}</p></div>}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ============================================================================
// Concepts browser — all 447 concepts, filterable by category
// ============================================================================

function ConceptsPanel() {
  const category = useStore((s) => s.conceptCategory);
  const setCategory = useStore((s) => s.setConceptCategory);
  const expandedId = useStore((s) => s.expandedId);
  const toggleExpanded = useStore((s) => s.toggleExpanded);

  const { data } = useQuery({
    queryKey: ["concepts"],
    queryFn: cortex.concepts,
    refetchInterval: 30_000,
  });

  const concepts = data?.concepts ?? [];
  const categories = ["all", ...Array.from(new Set(concepts.map((c) => c.category))).sort()];
  const filtered = category === "all" ? concepts : concepts.filter((c) => c.category === category);

  // Load detail for expanded concept
  const { data: detail } = useQuery({
    queryKey: ["memory-detail", expandedId],
    queryFn: () => cortex.memory(expandedId!),
    enabled: !!expandedId,
  });

  return (
    <Panel title="Concepts" badge={`${filtered.length}/${data?.count ?? 0}`}>
      {/* Category filter tabs */}
      <div className="px-3 py-1.5 border-b border-border-subtle flex items-center gap-1 overflow-x-auto no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-2 py-0.5 text-[9px] font-mono uppercase tracking-widest rounded whitespace-nowrap transition-colors ${
              category === cat ? "bg-accent-soft text-accent" : "text-text-tertiary hover:text-text-secondary"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Concept list */}
      <div className="max-h-[400px] overflow-y-auto divide-y divide-border-subtle">
        {filtered.map((c) => {
          const isExpanded = expandedId === c.id;
          return (
            <button
              key={c.id}
              onClick={() => toggleExpanded(c.id)}
              className={`w-full text-left px-4 py-2 transition-colors ${isExpanded ? "bg-surface-0/80" : "hover:bg-surface-0/40"}`}
            >
              <div className="flex items-center gap-2">
                <span className={`text-[9px] font-mono uppercase tracking-widest px-1 py-0.5 rounded shrink-0 ${CAT_STYLE[c.category] ?? "text-text-tertiary bg-surface-2"}`}>
                  {c.category}
                </span>
                <span className="text-[12px] text-text-primary leading-snug flex-1 min-w-0 line-clamp-1">{c.name}</span>
                <span className="text-[9px] font-mono text-accent tabular-nums shrink-0">s:{c.salience.toFixed(1)}</span>
              </div>

              {/* Expanded detail */}
              {isExpanded && detail && (
                <div className="mt-2 pt-2 border-t border-border-subtle">
                  <p className="text-[11px] text-text-secondary leading-relaxed">{detail.content}</p>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    <MiniBar label="Retention" value={detail.retentionStrength} />
                    <MiniBar label="Storage" value={detail.storageStrength} />
                    <MiniBar label="Retrieval" value={detail.retrievalStrength} />
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-[9px] font-mono text-text-tertiary">
                    <span>Reviews: {detail.reviewCount}</span>
                    <span>Created: {timeAgo(detail.createdAt)}</span>
                    {detail.source !== "unknown" && <span>Source: {detail.source}</span>}
                  </div>
                </div>
              )}
              {isExpanded && !detail && (
                <div className="mt-2 pt-2 border-t border-border-subtle">
                  <div className="h-3 bg-surface-2 rounded animate-pulse w-3/4" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

// ============================================================================
// Threads — full v2 data with body, project, tags
// ============================================================================

function ThreadsPanel() {
  const { data } = useQuery({
    queryKey: ["v2-threads"],
    queryFn: cortex.threads,
    refetchInterval: 15_000,
  });

  const threads = data?.threads;
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"priority" | "updated">("priority");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  if (!threads?.length) return <Skeleton title="Threads" rows={4} />;

  const statuses = ["all", ...Array.from(new Set(threads.map((t) => t.status))).sort()];
  const filtered = filterStatus === "all" ? threads : threads.filter((t) => t.status === filterStatus);
  const sorted = [...filtered].sort((a, b) =>
    sortBy === "priority"
      ? (b.priority ?? 0) - (a.priority ?? 0)
      : new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );

  return (
    <Panel title="Threads" badge={`${filtered.length}/${data?.count ?? threads.length}`}>
      {/* Controls */}
      <div className="px-3 py-1.5 border-b border-border-subtle flex items-center gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1">
          {statuses.map((s) => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={`px-1.5 py-0.5 text-[8px] font-mono uppercase tracking-widest rounded whitespace-nowrap transition-colors ${
                filterStatus === s ? "bg-accent-soft text-accent" : "text-text-tertiary hover:text-text-secondary"
              }`}>{s}</button>
          ))}
        </div>
        <button onClick={() => setSortBy(sortBy === "priority" ? "updated" : "priority")}
          className="text-[8px] font-mono text-text-tertiary hover:text-text-secondary px-1.5 py-0.5 rounded bg-surface-2 shrink-0">
          {sortBy === "priority" ? "by priority" : "by updated"}
        </button>
      </div>

      <div className="divide-y divide-border-subtle max-h-[500px] overflow-y-auto">
        {sorted.map((t) => {
          const isExp = expanded === t.id;
          return (
            <button key={t.id} onClick={() => setExpanded(isExp ? null : t.id)}
              className={`w-full text-left px-4 py-2.5 transition-colors ${isExp ? "bg-surface-0/80" : "hover:bg-surface-0/40"}`}>
              <div className="flex items-start gap-2">
                <div className={`shrink-0 mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center text-[9px] font-mono tabular-nums ${isExp ? "border-accent text-accent bg-accent/10" : "border-border-subtle text-accent"}`}>
                  {Math.round(t.priority * 100)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT[t.status] ?? "bg-text-tertiary"}`} />
                    <p className={`text-[12px] text-text-primary leading-snug ${isExp ? "" : "line-clamp-1"}`}>{t.title}</p>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className={`text-[8px] font-mono uppercase tracking-widest px-1 py-0.5 rounded ${KIND_STYLE[t.kind] ?? "text-text-tertiary bg-surface-2"}`}>{t.kind}</span>
                    {t.project && <span className="text-[8px] font-mono text-info bg-info/10 px-1 py-0.5 rounded">{t.project}</span>}
                    <span className="text-[9px] font-mono text-text-tertiary">{timeAgo(t.updated_at)}</span>
                  </div>

                  {/* Expanded detail */}
                  {isExp && (
                    <div className="mt-2 pt-2 border-t border-border-subtle space-y-2">
                      {t.body && <p className="text-[11px] text-text-secondary leading-relaxed">{t.body}</p>}
                      {t.next_step && (
                        <div>
                          <div className="text-[8px] font-mono uppercase tracking-widest text-text-tertiary mb-0.5">Next Step</div>
                          <p className="text-[11px] text-accent leading-relaxed">{t.next_step}</p>
                        </div>
                      )}
                      {t.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {t.tags.map((tag) => (
                            <span key={tag} className="text-[8px] font-mono text-text-tertiary bg-surface-2 px-1 py-0.5 rounded">{tag}</span>
                          ))}
                        </div>
                      )}
                      <div className="text-[9px] font-mono text-text-tertiary">
                        Created {timeAgo(t.created_at)} · {t.session_refs?.length ?? 0} sessions
                      </div>
                    </div>
                  )}
                </div>
                <span className={`text-[10px] text-text-tertiary shrink-0 transition-transform ${isExp ? "rotate-90" : ""}`}>›</span>
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

// ============================================================================
// System Health — coherence ring + memory strength + retention distribution
// ============================================================================

function SystemHealthPanel({ stats, coherence }: { stats?: StatsData; coherence?: CoherenceData }) {
  const { data: retention } = useQuery({
    queryKey: ["retention-distribution"],
    queryFn: cortex.retentionDistribution,
    refetchInterval: 60_000,
  });

  if (!stats && !coherence) return <Skeleton title="System Health" rows={6} />;

  const cohPct = coherence ? Math.round(coherence.coherence * 100) : 0;
  const ringColor = cohPct >= 90 ? "text-success" : cohPct >= 70 ? "text-warning" : "text-danger";

  return (
    <Panel title="System Health">
      <div className="px-4 pb-4">
        {/* Coherence */}
        {coherence && (
          <div className="flex items-center gap-3 mb-3">
            <div className="relative w-14 h-14 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-surface-0" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8"
                  className={ringColor} strokeDasharray={`${cohPct * 2.64} 264`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-sm font-mono tabular-nums font-bold ${ringColor}`}>{cohPct}</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-mono text-text-primary font-medium">Coherence</div>
              <div className="text-[9px] font-mono text-text-tertiary">{coherence.unresolved_contradictions} contradictions · {coherence.unresolved_tensions} tensions</div>
            </div>
          </div>
        )}

        {/* Strength bars */}
        {stats && (
          <div className="space-y-2 mb-3">
            {[
              { label: "Retention", value: stats.averageRetention, color: "bg-success" },
              { label: "Storage", value: stats.averageStorageStrength, color: "bg-info" },
              { label: "Retrieval", value: stats.averageRetrievalStrength, color: "bg-accent" },
            ].map((m) => <StrengthBar key={m.label} {...m} />)}
          </div>
        )}

        {/* Retention distribution chart */}
        {retention?.distribution && (
          <div className="pt-3 border-t border-border-subtle">
            <div className="text-[9px] font-mono uppercase tracking-widest text-text-tertiary mb-2">Retention Distribution</div>
            <RetentionChart buckets={retention.distribution} />
            {retention.byType && (
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5">
                {Object.entries(retention.byType).map(([type, count]) => (
                  <span key={type} className="text-[9px] font-mono text-text-tertiary">
                    <span className="text-text-secondary">{count}</span> {type}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Details */}
        {stats && (
          <div className="pt-2 mt-2 border-t border-border-subtle space-y-1">
            <InfoRow label="Embeddings" value={`${stats.withEmbeddings.toLocaleString()} (${stats.embeddingCoverage}%)`} />
            <InfoRow label="Model" value={stats.embeddingModel} />
            <InfoRow label="Due for Review" value={String(stats.dueForReview)} warn={stats.dueForReview > 0} />
          </div>
        )}
      </div>
    </Panel>
  );
}

function RetentionChart({ buckets }: { buckets: RetentionBucket[] }) {
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);
  return (
    <div className="flex items-end gap-0.5 h-12">
      {buckets.map((b) => {
        const h = b.count > 0 ? Math.max((b.count / maxCount) * 100, 4) : 0;
        return (
          <div key={b.range} className="flex-1 flex flex-col items-center gap-0.5" title={`${b.range}: ${b.count}`}>
            <div className="w-full bg-accent/60 rounded-t transition-all" style={{ height: `${h}%` }} />
            <span className="text-[7px] font-mono text-text-tertiary leading-none">{b.count > 0 ? b.count : ""}</span>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// Shared components
// ============================================================================

const STATUS_DOT: Record<string, string> = {
  open: "bg-text-tertiary", active: "bg-success", blocked: "bg-danger",
  parked: "bg-warning", resolved: "bg-success/50", done: "bg-success",
};
const KIND_STYLE: Record<string, string> = {
  work: "text-info bg-info/10", exploration: "text-accent bg-accent-soft",
  creative: "text-warning bg-warning/10", revenue: "text-success bg-success/10",
  meta: "text-text-tertiary bg-surface-2",
};
const CAT_STYLE: Record<string, string> = {
  belief: "text-accent bg-accent-soft", value: "text-success bg-success/10",
  pattern: "text-warning bg-warning/10", insight: "text-info bg-info/10",
  topic: "text-text-secondary bg-surface-2", observation: "text-text-tertiary bg-surface-2",
  project: "text-success bg-success/10", entity: "text-warning bg-warning/10",
};

function Panel({ title, badge, children }: { title: string; badge?: string; children: React.ReactNode }) {
  return (
    <div className="bg-surface-1 border border-border-subtle rounded-lg overflow-hidden flex flex-col">
      <div className="px-4 py-2 border-b border-border-subtle shrink-0 flex items-center justify-between">
        <h2 className="text-[10px] font-mono uppercase tracking-widest text-text-tertiary">{title}</h2>
        {badge && <span className="text-[10px] font-mono text-text-tertiary tabular-nums">{badge}</span>}
      </div>
      <div className="flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}

function Skeleton({ title, rows }: { title: string; rows: number }) {
  return (
    <Panel title={title}>
      <div className="px-4 py-4 space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i}><div className="h-3 bg-surface-2 rounded animate-pulse" style={{ width: `${50 + Math.random() * 40}%` }} /></div>
        ))}
      </div>
    </Panel>
  );
}

function StrengthBar({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex items-center justify-between mb-0.5">
        <span className="text-[10px] font-mono text-text-secondary">{label}</span>
        <span className="text-[10px] font-mono text-text-primary tabular-nums">{pct}%</span>
      </div>
      <div className="h-1 bg-surface-0 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function MiniBar({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex justify-between mb-0.5">
        <span className="text-[8px] font-mono text-text-tertiary">{label}</span>
        <span className="text-[8px] font-mono text-text-tertiary tabular-nums">{pct}%</span>
      </div>
      <div className="h-0.5 bg-surface-0 rounded-full overflow-hidden">
        <div className="h-full bg-accent/60 rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function InfoRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex justify-between text-[10px] font-mono text-text-tertiary">
      <span>{label}</span><span className={warn ? "text-warning" : ""}>{value}</span>
    </div>
  );
}

// ============================================================================
// Ops Log — operational breadcrumbs from v2
// ============================================================================

function OpsLogPanel() {
  const [limit, setLimit] = useState(20);
  const { data } = useQuery({
    queryKey: ["v2-ops", limit],
    queryFn: () => cortex.ops({ limit }),
    refetchInterval: 15_000,
  });

  const entries = data?.entries ?? [];
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!entries.length) return <Skeleton title="Ops Log" rows={5} />;

  const OPS_TYPE_STYLE: Record<string, string> = {
    milestone: "text-success bg-success/10",
    progress: "text-info bg-info/10",
    decision: "text-accent bg-accent-soft",
    error: "text-danger bg-danger/10",
    start: "text-text-secondary bg-surface-2",
    end: "text-text-tertiary bg-surface-2",
  };

  return (
    <Panel title="Ops Log" badge={`${entries.length}`}>
      <div className="divide-y divide-border-subtle max-h-[400px] overflow-y-auto">
        {entries.map((e) => {
          const isExp = expanded === e.id;
          return (
            <button key={e.id} onClick={() => setExpanded(isExp ? null : e.id)}
              className={`w-full text-left px-4 py-2 transition-colors ${isExp ? "bg-surface-0/80" : "hover:bg-surface-0/40"}`}>
              <div className="flex items-start gap-2">
                <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                  <span className={`text-[8px] font-mono uppercase tracking-widest px-1 py-0.5 rounded ${OPS_TYPE_STYLE[e.type] ?? "text-text-tertiary bg-surface-2"}`}>
                    {e.type}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-[11px] text-text-secondary leading-relaxed ${isExp ? "" : "line-clamp-2"}`}>{e.content}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {e.project && <span className="text-[8px] font-mono text-info bg-info/10 px-1 py-0.5 rounded">{e.project}</span>}
                    {e.session_ref && <span className="text-[8px] font-mono text-text-tertiary">{e.session_ref}</span>}
                  </div>
                  {isExp && e.keywords?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {e.keywords.map((kw) => (
                        <span key={kw} className="text-[8px] font-mono text-text-tertiary bg-surface-2 px-1 py-0.5 rounded">{kw}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {entries.length >= limit && (
        <button onClick={() => setLimit(limit + 20)}
          className="w-full py-2 text-[10px] font-mono text-accent hover:text-text-primary transition-colors border-t border-border-subtle">
          Load more
        </button>
      )}
    </Panel>
  );
}

// ============================================================================
// Memories Browser — paginated, sortable, filterable
// ============================================================================

function MemoriesBrowserPanel() {
  const [sort, setSort] = useState<string>("recent");
  const [limit, setLimit] = useState(25);
  const memoryCategory = useStore((s) => s.memoryCategory);
  const setMemoryCategory = useStore((s) => s.setMemoryCategory);
  const expandedId = useStore((s) => s.expandedId);
  const toggleExpanded = useStore((s) => s.toggleExpanded);

  const { data } = useQuery({
    queryKey: ["memories-browse", sort, limit, memoryCategory],
    queryFn: () => cortex.memories({
      sort,
      limit,
      category: memoryCategory === "all" ? undefined : memoryCategory,
    }),
    refetchInterval: 30_000,
  });

  const { data: detail } = useQuery({
    queryKey: ["memory-detail", expandedId],
    queryFn: () => cortex.memory(expandedId!),
    enabled: !!expandedId,
  });

  const memories = data?.memories ?? [];

  const MEM_CATEGORIES = ["all", "observation", "belief", "value", "pattern", "insight", "topic", "project", "entity"];
  const SORT_OPTIONS = [
    { value: "recent", label: "Recent" },
    { value: "retention", label: "Retention" },
    { value: "salience", label: "Salience" },
    { value: "reviews", label: "Reviews" },
  ];

  return (
    <Panel title="Memories" badge={`${memories.length}`}>
      {/* Controls */}
      <div className="px-3 py-1.5 border-b border-border-subtle flex items-center gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1">
          {MEM_CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setMemoryCategory(cat)}
              className={`px-1.5 py-0.5 text-[8px] font-mono uppercase tracking-widest rounded whitespace-nowrap transition-colors ${
                memoryCategory === cat ? "bg-accent-soft text-accent" : "text-text-tertiary hover:text-text-secondary"
              }`}>{cat}</button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)}
          className="text-[9px] font-mono text-text-tertiary bg-surface-2 border border-border-subtle rounded px-1.5 py-0.5 outline-none">
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Memories list */}
      <div className="divide-y divide-border-subtle max-h-[500px] overflow-y-auto">
        {memories.map((m) => {
          const isExp = expandedId === m.id;
          return (
            <button key={m.id} onClick={() => toggleExpanded(m.id)}
              className={`w-full text-left px-4 py-2.5 transition-colors ${isExp ? "bg-surface-0/80" : "hover:bg-surface-0/40"}`}>
              <div className="flex items-start gap-2">
                <span className={`text-[8px] font-mono uppercase tracking-widest px-1 py-0.5 rounded shrink-0 mt-0.5 ${CAT_STYLE[m.nodeType] ?? "text-text-tertiary bg-surface-2"}`}>
                  {m.nodeType}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`text-[11px] text-text-secondary leading-relaxed ${isExp ? "" : "line-clamp-2"}`}>
                    {m.content && m.content !== "undefined" ? (isExp ? m.content : truncate(m.content, 200)) : "—"}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[9px] font-mono text-accent tabular-nums">{Math.round(m.retentionStrength * 100)}%</span>
                    <span className="text-[9px] font-mono text-text-tertiary">{timeAgo(m.createdAt)}</span>
                    {m.tags?.filter((t) => t !== "undefined").map((tag) => (
                      <span key={tag} className="text-[8px] font-mono text-text-tertiary bg-surface-2 px-1 py-0.5 rounded">{tag}</span>
                    ))}
                  </div>

                  {/* Expanded detail */}
                  {isExp && detail && (
                    <div className="mt-2 pt-2 border-t border-border-subtle">
                      <div className="grid grid-cols-3 gap-2">
                        <MiniBar label="Retention" value={detail.retentionStrength} />
                        <MiniBar label="Storage" value={detail.storageStrength} />
                        <MiniBar label="Retrieval" value={detail.retrievalStrength} />
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-[9px] font-mono text-text-tertiary">
                        <span>Reviews: {detail.reviewCount}</span>
                        <span>Score: {Math.round(detail.combinedScore * 100)}%</span>
                        {detail.source !== "unknown" && <span>Source: {detail.source}</span>}
                        <span>Created: {timeAgo(detail.createdAt)}</span>
                        {detail.updatedAt !== detail.createdAt && <span>Updated: {timeAgo(detail.updatedAt)}</span>}
                      </div>
                    </div>
                  )}
                  {isExp && !detail && (
                    <div className="mt-2 pt-2 border-t border-border-subtle">
                      <div className="h-3 bg-surface-2 rounded animate-pulse w-3/4" />
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Load more */}
      {memories.length >= limit && (
        <button onClick={() => setLimit(limit + 25)}
          className="w-full py-2 text-[10px] font-mono text-accent hover:text-text-primary transition-colors border-t border-border-subtle">
          Load more
        </button>
      )}
    </Panel>
  );
}

// ============================================================================
// Recent Observations — from /api/home
// ============================================================================

function RecentObservationsPanel({ observations }: { observations?: Array<{ id: string; content: string; salience: number; created_at: string }> }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  if (!observations?.length) return <Skeleton title="Recent Observations" rows={4} />;

  return (
    <Panel title="Recent Observations" badge={`${observations.length}`}>
      <div className="divide-y divide-border-subtle max-h-[400px] overflow-y-auto">
        {observations.map((o) => {
          const isExp = expanded === o.id;
          return (
            <button key={o.id} onClick={() => setExpanded(isExp ? null : o.id)}
              className={`w-full text-left px-4 py-2 transition-colors ${isExp ? "bg-surface-0/80" : "hover:bg-surface-0/40"}`}>
              <p className={`text-[11px] text-text-secondary leading-relaxed ${isExp ? "" : "line-clamp-2"}`}>
                {o.content && o.content !== "undefined" ? o.content : "—"}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[9px] font-mono text-accent tabular-nums">s:{o.salience.toFixed(2)}</span>
                <span className="text-[9px] font-mono text-text-tertiary">{timeAgo(o.created_at)}</span>
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

// ============================================================================
// Main Dashboard
// ============================================================================

export function Dashboard() {
  const { data: stats } = useQuery({ queryKey: ["stats"], queryFn: cortex.stats, refetchInterval: 15_000, retry: 2 });
  const { data: home } = useQuery({ queryKey: ["home"], queryFn: cortex.home, refetchInterval: 10_000, retry: 2 });
  const { data: coherence } = useQuery({ queryKey: ["coherence"], queryFn: cortex.coherence, refetchInterval: 60_000, retry: 2 });

  return (
    <div className="p-4 space-y-3 max-w-[1800px] mx-auto">
      <DashboardHeader />
      <StatsStrip stats={stats} coherence={coherence} home={home} />

      {/* Row 1: Vitals + Threads (v2) + System Health */}
      <div className="grid grid-cols-3 gap-3" style={{ minHeight: 320 }}>
        <VitalsPanel vitals={home?.vitals} />
        <ThreadsPanel />
        <SystemHealthPanel stats={stats} coherence={coherence} />
      </div>

      {/* Row 2: Ops Log + Recent Observations */}
      <div className="grid grid-cols-2 gap-3">
        <OpsLogPanel />
        <RecentObservationsPanel observations={home?.recent_observations} />
      </div>

      {/* Row 3: Memories browser + Concepts browser */}
      <div className="grid grid-cols-2 gap-3">
        <MemoriesBrowserPanel />
        <ConceptsPanel />
      </div>
    </div>
  );
}
