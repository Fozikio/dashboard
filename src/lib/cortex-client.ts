// ============================================================================
// Cortex API Client — typed HTTP client for cortex Cloud Run
// ============================================================================

import type {
  HomeData,
  VitalsData,
  OpsResponse,
  OpsQuery,
  OpsEntry,
  OpsInput,
  OpsStatus,
  ThreadsResponse,
  ThreadQuery,
  Thread,
  ThreadInput,
  ThreadPatch,
  ContentResponse,
  ContentQuery,
  Content,
  ContentPatch,
  CoherenceData,
  StatsData,
  AgentSession,
  DailyCost,
  RevenueEvent,
  RetrievalAudit,
} from "@/types";

function getSettings() {
  const raw = localStorage.getItem("fozikio-settings");
  if (raw) {
    return JSON.parse(raw) as { cortexUrl: string; cortexToken: string };
  }
  // Fall back to env vars for dev
  const cortexUrl = import.meta.env.VITE_CORTEX_URL;
  const cortexToken = import.meta.env.VITE_CORTEX_TOKEN;
  if (cortexUrl) return { cortexUrl, cortexToken: cortexToken ?? "" };
  return null;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const settings = getSettings();
  if (!settings?.cortexUrl) {
    throw new Error("Cortex URL not configured. Open Settings.");
  }

  const url = `${settings.cortexUrl.replace(/\/$/, "")}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (settings.cortexToken) {
    headers["x-cortex-token"] = settings.cortexToken;
  }

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Cortex ${res.status}: ${body || res.statusText}`);
  }

  return res.json();
}

function buildQuery(params?: Record<string, unknown>): string {
  if (!params) return "";
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== ""
  );
  if (entries.length === 0) return "";
  return "?" + new URLSearchParams(
    entries.map(([k, v]) => [k, String(v)])
  ).toString();
}

async function get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  return request<T>(path + buildQuery(params));
}

async function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

async function put<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

async function patch<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export const cortex = {
  home: () => get<HomeData>("/api/home"),
  vitals: async (): Promise<VitalsData> => {
    // API returns vitals as array — transform to keyed record
    const raw = await get<{ vitals: Array<{ dimension: string; value: number; baseline: number; decay_rate?: number; note: string; last_updated?: string }> }>("/api/vitals");
    const vitals: VitalsData["vitals"] = {};
    for (const v of raw.vitals) {
      vitals[v.dimension] = {
        value: v.value,
        baseline: v.baseline,
        decay_rate: v.decay_rate ?? 0,
        note: v.note,
        last_updated: v.last_updated ?? new Date().toISOString(),
      };
    }
    return { vitals, triggers: [] };
  },
  coherence: () => get<CoherenceData>("/api/coherence"),
  stats: () => get<StatsData>("/api/stats"),
  search: (q: string, top_k?: number) => get<{ results: Array<{ id: string; name: string; definition: string; score: number; category?: string; salience?: number }> }>("/api/search", { q, top_k }),
  neighbors: (id: string) => post<{ neighbors: Array<{ id: string; name: string; definition: string; relation: string; weight: number }> }>("/api/v2/graph/neighbors", { concept_id: id }),
  memories: (params?: { limit?: number; offset?: number }) => get<{ memories: Array<{ id: string; content: string; nodeType: string; tags: string[]; retentionStrength: number; storageStrength: number; retrievalStrength: number; createdAt: string; updatedAt: string; source?: string; combinedScore: number }> }>("/api/memories", params as Record<string, unknown>),
  retrievalAudit: (days?: number) => get<RetrievalAudit>("/api/v2/retrieval-feedback/audit", { days }),

  // Telemetry endpoints
  sessions: (limit?: number) => get<AgentSession[]>("/api/ops/sessions", { limit }),
  costs: (days?: number) => get<DailyCost[]>("/api/ops/costs", { days }),
  revenue: (limit?: number) => get<RevenueEvent[]>("/api/ops/revenue", { limit }),

  ops: {
    list: (params?: OpsQuery) => get<OpsResponse>("/api/v2/ops", params as Record<string, unknown>),
    append: (entry: OpsInput) => post<OpsEntry>("/api/v2/ops", entry),
    update: (id: string, body: { status?: OpsStatus; next?: string; blocked?: string }) =>
      patch<OpsEntry>(`/api/v2/ops/${id}`, body),
  },

  threads: {
    list: (params?: ThreadQuery) => get<ThreadsResponse>("/api/v2/threads", params as Record<string, unknown>),
    get: (id: string) => get<Thread>(`/api/v2/threads/${id}`),
    create: (thread: ThreadInput) => post<Thread>("/api/v2/threads", thread),
    update: (id: string, body: ThreadPatch) => put<Thread>(`/api/v2/threads/${id}`, body),
    resolve: (id: string, resolution: string) =>
      put<Thread>(`/api/v2/threads/${id}/resolve`, { resolution }),
  },

  content: {
    list: (params?: ContentQuery) => get<ContentResponse>("/api/v2/content", params as Record<string, unknown>),
    get: (id: string) => get<Content>(`/api/v2/content/${id}`),
    update: (id: string, body: ContentPatch) => put<Content>(`/api/v2/content/${id}`, body),
  },
};
