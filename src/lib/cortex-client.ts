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
} from "@/types";

function getSettings() {
  const raw = localStorage.getItem("fozikio-settings");
  if (!raw) return null;
  return JSON.parse(raw) as { cortexUrl: string; cortexToken: string };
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
  vitals: () => get<VitalsData>("/api/vitals"),
  coherence: () => get<CoherenceData>("/api/coherence"),
  stats: () => get<StatsData>("/api/stats"),
  search: (q: string) => get<{ results: Array<{ id: string; name: string; definition: string; score: number }> }>("/api/search", { q }),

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
