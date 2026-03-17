// ============================================================================
// Cortex API client — connects to cortex-engine REST API
// ============================================================================

function getConfig(): { url: string; token: string } {
  const raw = localStorage.getItem("cortex-settings");
  if (raw) {
    const parsed = JSON.parse(raw) as { url?: string; token?: string };
    if (parsed.url) return { url: parsed.url, token: parsed.token ?? "" };
  }
  const cli = (window as unknown as Record<string, unknown>).__CORTEX_CONFIG__ as
    | { url?: string; token?: string } | undefined;
  if (cli?.url) return { url: cli.url, token: cli.token ?? "" };
  if (import.meta.env.VITE_CORTEX_URL) {
    return { url: import.meta.env.VITE_CORTEX_URL, token: import.meta.env.VITE_CORTEX_TOKEN ?? "" };
  }
  // When served from cortex-engine itself, use same origin
  return { url: typeof window !== "undefined" ? window.location.origin : "http://localhost:8080", token: "" };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { url, token } = getConfig();
  const base = url.replace(/\/$/, "");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["x-cortex-token"] = token;
  const res = await fetch(`${base}${path}`, { ...options, headers });
  if (!res.ok) throw new Error(`${res.status}: ${await res.text().catch(() => res.statusText)}`);
  return res.json();
}

function get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  let qs = "";
  if (params) {
    const entries = Object.entries(params).filter(([, v]) => v != null && v !== "");
    if (entries.length) qs = "?" + new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
  }
  return request<T>(path + qs);
}

function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body: JSON.stringify(body) });
}

// ---- Types ----

export interface Concept {
  id: string;
  name: string;
  category: string;
  salience: number;
}

export interface Memory {
  id: string;
  content: string;
  nodeType: string;
  tags: string[];
  retentionStrength: number;
  storageStrength: number;
  retrievalStrength: number;
  createdAt: string;
  updatedAt: string;
  source: string;
  reviewCount: number;
  combinedScore: number;
  salience?: number;
}

export interface Vital {
  dimension: string;
  value: number;
  baseline: number;
  note: string;
}

export interface HomeThread {
  id: string;
  title: string;
  status: string;
  kind: string;
  priority: number;
  next_step?: string;
  updated_at: string;
}

export interface Observation {
  id: string;
  content: string;
  salience: number;
  created_at: string;
}

export interface HomeData {
  vitals: Vital[];
  threads: HomeThread[];
  signals: unknown[];
  recent_observations: Observation[];
  memory_count: number;
}

export interface StatsData {
  totalMemories: number;
  totalObservations: number;
  totalConcepts: number;
  dueForReview: number;
  averageRetention: number;
  averageStorageStrength: number;
  averageRetrievalStrength: number;
  withEmbeddings: number;
  embeddingCoverage: number;
  embeddingModel: string;
}

export interface CoherenceData {
  coherence: number;
  total_memories: number;
  unresolved_contradictions: number;
  unresolved_tensions: number;
  interpretation: string;
}

export interface TimelineDay {
  date: string;
  count: number;
  memories: Memory[];
}

export interface RetentionBucket {
  range: string;
  count: number;
}

export interface GraphData {
  nodes: Array<{ id: string; name?: string; category?: string; salience?: number }>;
  edges: Array<{ source: string; target: string; weight?: number }>;
  nodeCount: number;
  edgeCount: number;
}

export interface SearchResult {
  id: string;
  content: string;
  nodeType: string;
  retentionStrength: number;
  storageStrength: number;
  retrievalStrength: number;
  combinedScore: number;
  createdAt: string;
  tags?: string[];
}

export interface V2Thread {
  id: string;
  title: string;
  body: string;
  kind: string;
  project: string;
  tags: string[];
  status: string;
  priority: number;
  session_refs: string[];
  related_memory_ids: string[];
  created_at: string;
  updated_at: string;
  next_step?: string;
}

export interface OpsEntry {
  id: string;
  content: string;
  type: string;
  project: string;
  status: string;
  session_type: string;
  session_ref: string;
  keywords: string[];
  created_at?: string;
}

// ---- API ----

export const cortex = {
  health: () => get<{ status: string; version?: string; tools?: number }>("/health"),
  stats: () => get<StatsData>("/api/stats"),
  home: () => get<HomeData>("/api/home"),
  coherence: () => get<CoherenceData>("/api/coherence"),

  // Concepts — the full knowledge graph node list
  concepts: () => get<{ count: number; concepts: Concept[] }>("/api/concepts"),

  // Memories — browsable, sortable
  memories: (params?: { limit?: number; sort?: string; category?: string }) =>
    get<{ total: number; memories: Memory[] }>("/api/memories", params as Record<string, unknown>),

  // Single memory detail
  memory: (id: string) => get<Memory>(`/api/memories/${id}`),

  // Search
  search: (q: string, top_k = 12) =>
    get<{ query: string; total: number; durationMs: number; results: SearchResult[] }>("/api/search", { q, top_k }),

  // Timeline
  timeline: (days = 14) =>
    get<{ days: number; totalMemories: number; timeline: TimelineDay[] }>("/api/timeline", { days }),

  // Retention distribution
  retentionDistribution: () =>
    get<{ distribution: RetentionBucket[]; byType: Record<string, number> }>("/api/retention-distribution"),

  // Graph
  graph: (depth = 2) => get<GraphData>("/api/graph", { depth }),

  // v2 endpoints (require auth token)
  threads: () => get<{ count: number; threads: V2Thread[] }>("/api/v2/threads"),
  ops: (params?: { limit?: number; project?: string }) =>
    get<{ entries: OpsEntry[] }>("/api/v2/ops", params as Record<string, unknown>),

  // Write
  observe: (content: string) => post<{ id: string }>("/api/observe", { content }),
};

// ---- Helpers ----

export function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

export function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}
