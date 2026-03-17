import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { cortex, timeAgo, truncate } from "@/lib/cortex.ts";
import type { Vital, StatsData, CoherenceData, HomeData, RetentionBucket } from "@/lib/cortex.ts";
import { useStore } from "@/lib/store.ts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import { Separator } from "@/components/ui/separator.tsx";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip.tsx";

// ============================================================================
// Section nav — sticky sidebar with jump-to anchors
// ============================================================================

const SECTIONS = [
  { id: "stats", label: "Stats" },
  { id: "vitals", label: "Vitals" },
  { id: "threads", label: "Threads" },
  { id: "health", label: "Health" },
  { id: "ops", label: "Ops Log" },
  { id: "observations", label: "Observations" },
  { id: "memories", label: "Memories" },
  { id: "concepts", label: "Concepts" },
];

function SectionNav() {
  const [active, setActive] = useState("stats");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav className="sticky top-4 space-y-0.5 pt-2">
      {SECTIONS.map((s) => (
        <button key={s.id} onClick={() => scrollTo(s.id)}
          className={`w-full text-left px-3 py-1.5 text-[11px] font-mono rounded transition-colors ${
            active === s.id
              ? "bg-primary/15 text-primary font-medium"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          }`}>
          {s.label}
        </button>
      ))}
    </nav>
  );
}

// ============================================================================
// Stats strip — compact key metrics with inline sub-text
// ============================================================================

function StatsStrip({ stats, coherence, home }: { stats?: StatsData; coherence?: CoherenceData; home?: HomeData }) {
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
    <div id="stats" className="grid grid-cols-3 lg:grid-cols-6 gap-2">
      {items.map((item) => (
        <Card key={item.label} className="py-2 px-3 gap-0 hover:border-border transition-colors">
          <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{item.label}</div>
          <div className={`text-xl font-mono tabular-nums leading-tight mt-0.5 ${item.color ?? "text-foreground"}`}>{item.value}</div>
          {item.sub && <div className="text-[10px] font-mono text-muted-foreground mt-0.5">{item.sub}</div>}
        </Card>
      ))}
    </div>
  );
}

// ============================================================================
// Vitals
// ============================================================================

function VitalsPanel({ vitals }: { vitals?: Vital[] }) {
  if (!vitals?.length) return <SkeletonCard title="Vitals" rows={6} />;
  return (
    <Card className="flex flex-col overflow-hidden" id="vitals">
      <PanelHeader title="Vitals" badge={`${vitals.length}`} />
      <CardContent className="space-y-3 px-4 pb-3 pt-3">
        {vitals.map((v) => {
          const pct = Math.round(v.value * 100);
          const diff = v.value - v.baseline;
          const isFrust = v.dimension === "frustration";
          const barColor = isFrust
            ? v.value > 0.5 ? "bg-danger" : v.value > 0.3 ? "bg-warning" : "bg-success"
            : v.value > 0.6 ? "bg-success" : v.value > 0.3 ? "bg-warning" : "bg-danger";
          return (
            <div key={v.dimension} className="group cursor-default">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono text-muted-foreground capitalize">{v.dimension.replace(/_/g, " ")}</span>
                <div className="flex items-center gap-1.5">
                  {diff !== 0 && (
                    <Badge variant="outline" className={`text-[10px] px-1 py-0 ${(isFrust ? diff < 0 : diff > 0) ? "text-success border-success/30" : "text-danger border-danger/30"}`}>
                      {diff > 0 ? "+" : ""}{(diff * 100).toFixed(0)}
                    </Badge>
                  )}
                  <span className="text-xs font-mono text-foreground tabular-nums font-medium">{pct}</span>
                </div>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${pct}%` }} />
              </div>
              {v.note && (
                <div className="max-h-0 group-hover:max-h-20 overflow-hidden transition-all duration-200">
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{truncate(v.note, 160)}</p>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Concepts browser
// ============================================================================

function ConceptsPanel() {
  const category = useStore((s) => s.conceptCategory);
  const setCategory = useStore((s) => s.setConceptCategory);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["concepts"],
    queryFn: cortex.concepts,
    refetchInterval: 30_000,
  });

  const concepts = data?.concepts ?? [];
  const categories = ["all", ...Array.from(new Set(concepts.map((c) => c.category))).sort()];
  const filtered = category === "all" ? concepts : concepts.filter((c) => c.category === category);

  const { data: detail } = useQuery({
    queryKey: ["concept-detail", expanded],
    queryFn: () => cortex.memory(expanded!),
    enabled: !!expanded,
  });

  return (
    <Card className="flex flex-col overflow-hidden" id="concepts">
      <PanelHeader title="Concepts" badge={`${filtered.length}/${data?.count ?? 0}`} />

      <div className="px-2 py-1.5 border-b border-border">
        <Tabs value={category} onValueChange={setCategory}>
          <TabsList className="h-7 bg-transparent flex-wrap gap-0.5">
            {categories.map((cat) => (
              <TabsTrigger key={cat} value={cat} className={TAB_CLS}>{cat}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <ScrollArea className="max-h-[400px]">
        <div className="divide-y divide-border">
          {filtered.map((c) => {
            const isExpanded = expanded === c.id;
            return (
              <button key={c.id} onClick={() => setExpanded(isExpanded ? null : c.id)}
                className={`w-full text-left px-4 py-2 transition-colors cursor-pointer ${isExpanded ? "bg-muted/50" : "hover:bg-muted/30"}`}>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-[10px] font-mono uppercase shrink-0 ${CAT_BADGE[c.category] ?? ""}`}>
                    {c.category}
                  </Badge>
                  <span className="text-xs text-foreground leading-snug flex-1 min-w-0 line-clamp-1">{c.name}</span>
                  <span className="text-[10px] font-mono text-primary tabular-nums shrink-0">s:{c.salience.toFixed(1)}</span>
                  <Chevron open={isExpanded} />
                </div>
                {isExpanded && detail && (
                  <div className="mt-2 pt-2 border-t border-border space-y-2">
                    <p className="text-xs text-muted-foreground leading-relaxed">{detail.content}</p>
                    <div className="grid grid-cols-3 gap-2">
                      <MiniProgress label="Retention" value={detail.retentionStrength} />
                      <MiniProgress label="Storage" value={detail.storageStrength} />
                      <MiniProgress label="Retrieval" value={detail.retrievalStrength} />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
                      <span>Reviews: {detail.reviewCount}</span>
                      <span>Created: {timeAgo(detail.createdAt)}</span>
                      {detail.source !== "unknown" && <span>Source: {detail.source}</span>}
                    </div>
                  </div>
                )}
                {isExpanded && !detail && <LoadingBar />}
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </Card>
  );
}

// ============================================================================
// Threads — full v2 data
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

  if (!threads?.length) return <SkeletonCard title="Threads" rows={4} />;

  const statuses = ["all", ...Array.from(new Set(threads.map((t) => t.status))).sort()];
  const filtered = filterStatus === "all" ? threads : threads.filter((t) => t.status === filterStatus);
  const sorted = [...filtered].sort((a, b) =>
    sortBy === "priority"
      ? (b.priority ?? 0) - (a.priority ?? 0)
      : new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );

  return (
    <Card className="flex flex-col overflow-hidden" id="threads">
      <PanelHeader title="Threads" badge={`${filtered.length}/${data?.count ?? threads.length}`} />

      <div className="px-2 py-1.5 border-b border-border flex items-center gap-2">
        <Tabs value={filterStatus} onValueChange={setFilterStatus} className="flex-1">
          <TabsList className="h-7 bg-transparent gap-0.5">
            {statuses.map((s) => (
              <TabsTrigger key={s} value={s} className={TAB_CLS}>{s}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as "priority" | "updated")}
          className="text-[10px] font-mono text-muted-foreground bg-muted border border-border rounded px-1.5 py-1 outline-none cursor-pointer">
          <option value="priority">By priority</option>
          <option value="updated">By updated</option>
        </select>
      </div>

      <ScrollArea className="max-h-[500px]">
        <div className="divide-y divide-border">
          {sorted.map((t) => {
            const isExp = expanded === t.id;
            return (
              <button key={t.id} onClick={() => setExpanded(isExp ? null : t.id)}
                className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${isExp ? "bg-muted/50 border-l-2 border-l-primary" : "hover:bg-muted/30"}`}>
                <div className="flex items-start gap-2">
                  <div className={`shrink-0 mt-0.5 w-7 h-7 rounded-full border flex items-center justify-center text-[10px] font-mono tabular-nums ${isExp ? "border-primary text-primary bg-primary/10" : "border-border text-primary"}`}>
                    {Math.round(t.priority * 100)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[t.status] ?? "bg-muted-foreground"}`} />
                          </TooltipTrigger>
                          <TooltipContent><p className="text-xs font-mono">{t.status}</p></TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <p className={`text-xs text-foreground leading-snug ${isExp ? "" : "line-clamp-1"}`}>{t.title}</p>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <Badge variant="outline" className={`text-[10px] font-mono uppercase ${KIND_BADGE[t.kind] ?? ""}`}>{t.kind}</Badge>
                      {t.project && <Badge variant="secondary" className="text-[10px] font-mono">{t.project}</Badge>}
                      <span className="text-[10px] font-mono text-muted-foreground">{timeAgo(t.updated_at)}</span>
                    </div>

                    {isExp && (
                      <div className="mt-2 pt-2 border-t border-border space-y-2">
                        {t.body && <p className="text-xs text-muted-foreground leading-relaxed">{t.body}</p>}
                        {t.next_step && (
                          <div className="bg-primary/5 rounded-md px-3 py-2">
                            <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-0.5">Next Step</div>
                            <p className="text-xs text-primary leading-relaxed">{t.next_step}</p>
                          </div>
                        )}
                        {t.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {t.tags.map((tag) => (
                              <Badge key={tag} variant="outline" className="text-[10px] font-mono">{tag}</Badge>
                            ))}
                          </div>
                        )}
                        <div className="text-[10px] font-mono text-muted-foreground">
                          Created {timeAgo(t.created_at)} · {t.session_refs?.length ?? 0} sessions
                        </div>
                      </div>
                    )}
                  </div>
                  <Chevron open={isExp} />
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </Card>
  );
}

// ============================================================================
// System Health
// ============================================================================

function SystemHealthPanel({ stats, coherence }: { stats?: StatsData; coherence?: CoherenceData }) {
  const { data: retention } = useQuery({
    queryKey: ["retention-distribution"],
    queryFn: cortex.retentionDistribution,
    refetchInterval: 60_000,
  });

  if (!stats && !coherence) return <SkeletonCard title="System Health" rows={6} />;

  const cohPct = coherence ? Math.round(coherence.coherence * 100) : 0;
  const ringColor = cohPct >= 90 ? "text-success" : cohPct >= 70 ? "text-warning" : "text-danger";

  return (
    <Card className="flex flex-col overflow-hidden" id="health">
      <PanelHeader title="System Health" />
      <CardContent className="px-4 pb-4 pt-3 space-y-3">
        {coherence && (
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8"
                  className={ringColor} strokeDasharray={`${cohPct * 2.64} 264`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-sm font-mono tabular-nums font-bold ${ringColor}`}>{cohPct}</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-mono text-foreground font-medium">Coherence</div>
              <div className="text-[10px] font-mono text-muted-foreground">{coherence.unresolved_contradictions} contradictions · {coherence.unresolved_tensions} tensions</div>
            </div>
          </div>
        )}

        {stats && (
          <div className="space-y-2.5">
            {[
              { label: "Retention", value: stats.averageRetention },
              { label: "Storage", value: stats.averageStorageStrength },
              { label: "Retrieval", value: stats.averageRetrievalStrength },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono text-muted-foreground">{m.label}</span>
                  <span className="text-xs font-mono text-foreground tabular-nums">{Math.round(m.value * 100)}%</span>
                </div>
                <Progress value={m.value * 100} className="h-1.5" />
              </div>
            ))}
          </div>
        )}

        {retention?.distribution && (
          <>
            <Separator />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-2">Retention Distribution</div>
              <RetentionChart buckets={retention.distribution} />
              {retention.byType && (
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5">
                  {Object.entries(retention.byType).map(([type, count]) => (
                    <span key={type} className="text-[10px] font-mono text-muted-foreground">
                      <span className="text-foreground">{count as number}</span> {type}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {stats && (
          <>
            <Separator />
            <div className="space-y-1">
              <InfoRow label="Embeddings" value={`${stats.withEmbeddings.toLocaleString()} (${stats.embeddingCoverage}%)`} />
              <InfoRow label="Model" value={stats.embeddingModel} />
              <InfoRow label="Due for Review" value={String(stats.dueForReview)} warn={stats.dueForReview > 0} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function RetentionChart({ buckets }: { buckets: RetentionBucket[] }) {
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);
  return (
    <TooltipProvider>
      <div className="flex items-end gap-1 h-20">
        {buckets.map((b) => {
          const h = b.count > 0 ? Math.max((b.count / maxCount) * 100, 4) : 0;
          return (
            <Tooltip key={b.range}>
              <TooltipTrigger>
                <div className="flex-1 flex flex-col items-center gap-0.5 cursor-default" style={{ minWidth: 16 }}>
                  <div className="w-full bg-primary/60 rounded-t transition-all" style={{ height: `${h}%` }} />
                  <span className="text-[9px] font-mono text-muted-foreground leading-none">{b.count > 0 ? b.count : ""}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs font-mono">{b.range}: {b.count}</p></TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}

// ============================================================================
// Ops Log
// ============================================================================

function OpsLogPanel() {
  const [limit, setLimit] = useState(20);
  const [filterType, setFilterType] = useState<string>("all");
  const { data, isError, refetch } = useQuery({
    queryKey: ["v2-ops", limit],
    queryFn: () => cortex.ops({ limit }),
    refetchInterval: 15_000,
  });

  const allEntries = data?.entries ?? [];
  const entries = filterType === "all" ? allEntries : allEntries.filter((e) => e.type === filterType);
  const [expanded, setExpanded] = useState<string | null>(null);

  const opsTypes = ["all", ...Array.from(new Set(allEntries.map((e) => e.type))).sort()];

  if (isError) return <ErrorCard title="Ops Log" onRetry={refetch} />;
  if (!allEntries.length) return <SkeletonCard title="Ops Log" rows={5} />;

  return (
    <Card className="flex flex-col overflow-hidden" id="ops">
      <PanelHeader title="Ops Log" badge={`${entries.length}`} />

      {/* Type filter */}
      <div className="px-2 py-1.5 border-b border-border">
        <Tabs value={filterType} onValueChange={setFilterType}>
          <TabsList className="h-7 bg-transparent gap-0.5">
            {opsTypes.map((t) => (
              <TabsTrigger key={t} value={t} className={TAB_CLS}>{t}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <ScrollArea className="max-h-[400px]">
        <div className="divide-y divide-border">
          {entries.map((e) => {
            const isExp = expanded === e.id;
            return (
              <button key={e.id} onClick={() => setExpanded(isExp ? null : e.id)}
                className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${isExp ? "bg-muted/50 border-l-2 border-l-primary" : "hover:bg-muted/30"}`}>
                <div className="flex items-start gap-2">
                  <Badge variant="outline" className={`text-[10px] font-mono uppercase shrink-0 mt-0.5 ${OPS_BADGE[e.type] ?? ""}`}>
                    {e.type}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs text-muted-foreground leading-relaxed ${isExp ? "" : "line-clamp-2"}`}>{e.content}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      {e.project && <Badge variant="secondary" className="text-[10px] font-mono">{e.project}</Badge>}
                      {e.session_ref && <span className="text-[10px] font-mono text-muted-foreground">{e.session_ref}</span>}
                    </div>
                    {isExp && e.keywords?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {e.keywords.map((kw) => (
                          <Badge key={kw} variant="outline" className="text-[10px] font-mono">{kw}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <Chevron open={isExp} />
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>
      {allEntries.length >= limit && (
        <button onClick={() => setLimit(limit + 20)}
          className="w-full py-2 text-xs font-mono text-primary hover:text-foreground transition-colors border-t border-border">
          Load more ({allEntries.length} loaded)
        </button>
      )}
    </Card>
  );
}

// ============================================================================
// Memories Browser
// ============================================================================

function MemoriesBrowserPanel() {
  const [sort, setSort] = useState<string>("recent");
  const [limit, setLimit] = useState(25);
  const memoryCategory = useStore((s) => s.memoryCategory);
  const setMemoryCategory = useStore((s) => s.setMemoryCategory);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data, isError, refetch } = useQuery({
    queryKey: ["memories-browse", sort, limit, memoryCategory],
    queryFn: () => cortex.memories({
      sort,
      limit,
      category: memoryCategory === "all" ? undefined : memoryCategory,
    }),
    refetchInterval: 30_000,
  });

  const { data: detail } = useQuery({
    queryKey: ["memory-detail-browse", expanded],
    queryFn: () => cortex.memory(expanded!),
    enabled: !!expanded,
  });

  const memories = data?.memories ?? [];

  const MEM_CATEGORIES = ["all", "observation", "belief", "value", "pattern", "insight", "topic", "project", "entity"];
  const SORT_OPTIONS = [
    { value: "recent", label: "Recent" },
    { value: "retention", label: "Retention" },
    { value: "salience", label: "Salience" },
    { value: "reviews", label: "Reviews" },
  ];

  if (isError) return <ErrorCard title="Memories" onRetry={refetch} />;

  return (
    <Card className="flex flex-col overflow-hidden" id="memories">
      <PanelHeader title="Memories" badge={`${memories.length} loaded`} />

      <div className="px-2 py-1.5 border-b border-border flex items-center gap-2">
        <Tabs value={memoryCategory} onValueChange={setMemoryCategory} className="flex-1">
          <TabsList className="h-7 bg-transparent flex-wrap gap-0.5">
            {MEM_CATEGORIES.map((cat) => (
              <TabsTrigger key={cat} value={cat} className={TAB_CLS}>{cat}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <select value={sort} onChange={(e) => setSort(e.target.value)}
          className="text-[10px] font-mono text-muted-foreground bg-muted border border-border rounded px-1.5 py-1 outline-none cursor-pointer">
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <ScrollArea className="max-h-[500px]">
        <div className="divide-y divide-border">
          {memories.length === 0 && (
            <div className="px-4 py-8 text-center text-xs font-mono text-muted-foreground">No memories found</div>
          )}
          {memories.map((m) => {
            const isExp = expanded === m.id;
            return (
              <button key={m.id} onClick={() => setExpanded(isExp ? null : m.id)}
                className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${isExp ? "bg-muted/50 border-l-2 border-l-primary" : "hover:bg-muted/30"}`}>
                <div className="flex items-start gap-2">
                  <Badge variant="outline" className={`text-[10px] font-mono uppercase shrink-0 mt-0.5 ${CAT_BADGE[m.nodeType] ?? ""}`}>
                    {m.nodeType}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs text-muted-foreground leading-relaxed ${isExp ? "" : "line-clamp-2"}`}>
                      {m.content && m.content !== "undefined" ? (isExp ? m.content : truncate(m.content, 200)) : "—"}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono text-primary tabular-nums">{Math.round(m.retentionStrength * 100)}%</span>
                      <span className="text-[10px] font-mono text-muted-foreground">{timeAgo(m.createdAt)}</span>
                      {m.tags?.filter((t) => t !== "undefined").map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[10px] font-mono">{tag}</Badge>
                      ))}
                    </div>

                    {isExp && detail && (
                      <div className="mt-2 pt-2 border-t border-border space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          <MiniProgress label="Retention" value={detail.retentionStrength} />
                          <MiniProgress label="Storage" value={detail.storageStrength} />
                          <MiniProgress label="Retrieval" value={detail.retrievalStrength} />
                        </div>
                        <div className="flex items-center gap-3 text-[10px] font-mono text-muted-foreground">
                          <span>Reviews: {detail.reviewCount}</span>
                          <span>Score: {Math.round(detail.combinedScore * 100)}%</span>
                          {detail.source !== "unknown" && <span>Source: {detail.source}</span>}
                          <span>Created: {timeAgo(detail.createdAt)}</span>
                        </div>
                      </div>
                    )}
                    {isExp && !detail && <LoadingBar />}
                  </div>
                  <Chevron open={isExp} />
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>

      {memories.length >= limit && (
        <button onClick={() => setLimit(limit + 25)}
          className="w-full py-2 text-xs font-mono text-primary hover:text-foreground transition-colors border-t border-border">
          Load more ({memories.length} loaded)
        </button>
      )}
    </Card>
  );
}

// ============================================================================
// Recent Observations
// ============================================================================

function RecentObservationsPanel({ observations }: { observations?: Array<{ id: string; content: string; salience: number; created_at: string }> }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  if (!observations?.length) return <SkeletonCard title="Recent Observations" rows={4} />;

  return (
    <Card className="flex flex-col overflow-hidden" id="observations">
      <PanelHeader title="Recent Observations" badge={`${observations.length}`} />
      <ScrollArea className="max-h-[400px]">
        <div className="divide-y divide-border">
          {observations.map((o) => {
            const isExp = expanded === o.id;
            return (
              <button key={o.id} onClick={() => setExpanded(isExp ? null : o.id)}
                className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${isExp ? "bg-muted/50" : "hover:bg-muted/30"}`}>
                <p className={`text-xs text-muted-foreground leading-relaxed ${isExp ? "" : "line-clamp-2"}`}>
                  {o.content && o.content !== "undefined" ? o.content : "—"}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-[10px] font-mono text-primary">s:{o.salience.toFixed(2)}</Badge>
                  <span className="text-[10px] font-mono text-muted-foreground">{timeAgo(o.created_at)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </Card>
  );
}

// ============================================================================
// Shared components
// ============================================================================

const TAB_CLS = "text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 h-auto data-[state=active]:bg-primary/15 data-[state=active]:text-primary";

const STATUS_DOT: Record<string, string> = {
  open: "bg-muted-foreground", active: "bg-success", blocked: "bg-danger",
  parked: "bg-warning", resolved: "bg-success/50", done: "bg-success",
};

const KIND_BADGE: Record<string, string> = {
  work: "text-info border-info/30", exploration: "text-primary border-primary/30",
  creative: "text-warning border-warning/30", revenue: "text-success border-success/30",
  meta: "text-muted-foreground",
};

const CAT_BADGE: Record<string, string> = {
  belief: "text-primary border-primary/30", value: "text-success border-success/30",
  pattern: "text-warning border-warning/30", insight: "text-info border-info/30",
  topic: "text-muted-foreground", observation: "text-muted-foreground",
  project: "text-success border-success/30", entity: "text-warning border-warning/30",
};

const OPS_BADGE: Record<string, string> = {
  milestone: "text-success border-success/30",
  progress: "text-info border-info/30",
  decision: "text-primary border-primary/30",
  error: "text-danger border-danger/30",
  start: "text-muted-foreground",
  end: "text-muted-foreground",
};

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  );
}

function PanelHeader({ title, badge }: { title: string; badge?: string }) {
  return (
    <CardHeader className="px-4 py-2.5 border-b border-border flex-row items-center justify-between space-y-0">
      <CardTitle className="text-xs font-mono uppercase tracking-widest text-muted-foreground font-normal">{title}</CardTitle>
      {badge && <span className="text-[10px] font-mono text-muted-foreground tabular-nums">{badge}</span>}
    </CardHeader>
  );
}

function SkeletonCard({ title, rows }: { title: string; rows: number }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <PanelHeader title={title} />
      <CardContent className="px-4 py-4 space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i}><div className="h-3 bg-muted rounded animate-pulse" style={{ width: `${50 + Math.random() * 40}%` }} /></div>
        ))}
      </CardContent>
    </Card>
  );
}

function ErrorCard({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <PanelHeader title={title} />
      <CardContent className="px-4 py-8 text-center space-y-2">
        <p className="text-xs font-mono text-danger">Failed to load data</p>
        <button onClick={onRetry} className="text-xs font-mono text-primary hover:text-foreground transition-colors underline">
          Retry
        </button>
      </CardContent>
    </Card>
  );
}

function MiniProgress({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex justify-between mb-0.5">
        <span className="text-[10px] font-mono text-muted-foreground">{label}</span>
        <span className="text-[10px] font-mono text-muted-foreground tabular-nums">{pct}%</span>
      </div>
      <Progress value={pct} className="h-1" />
    </div>
  );
}

function LoadingBar() {
  return (
    <div className="mt-2 pt-2 border-t border-border">
      <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
    </div>
  );
}

function InfoRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex justify-between text-xs font-mono text-muted-foreground">
      <span>{label}</span><span className={warn ? "text-warning" : ""}>{value}</span>
    </div>
  );
}

// ============================================================================
// Main Dashboard — sidebar nav + content
// ============================================================================

export function Dashboard() {
  const { data: stats } = useQuery({ queryKey: ["stats"], queryFn: cortex.stats, refetchInterval: 15_000, retry: 2 });
  const { data: home } = useQuery({ queryKey: ["home"], queryFn: cortex.home, refetchInterval: 10_000, retry: 2 });
  const { data: coherence } = useQuery({ queryKey: ["coherence"], queryFn: cortex.coherence, refetchInterval: 60_000, retry: 2 });

  return (
    <div className="flex max-w-[1900px] mx-auto">
      {/* Sidebar nav — hidden on small screens */}
      <div className="hidden lg:block w-[140px] shrink-0 px-2">
        <SectionNav />
      </div>

      {/* Main content */}
      <div className="flex-1 p-4 space-y-3 min-w-0">
        <StatsStrip stats={stats} coherence={coherence} home={home} />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr_1fr] gap-3">
          <VitalsPanel vitals={home?.vitals} />
          <ThreadsPanel />
          <SystemHealthPanel stats={stats} coherence={coherence} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <OpsLogPanel />
          <RecentObservationsPanel observations={home?.recent_observations} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <MemoriesBrowserPanel />
          <ConceptsPanel />
        </div>
      </div>
    </div>
  );
}
