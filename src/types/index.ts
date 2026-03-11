// ============================================================================
// Fozikio Dashboard — Shared Types
// Mirrors cortex API response shapes
// ============================================================================

// ---- Vitals ----

export interface Vital {
  value: number;
  baseline: number;
  decay_rate: number;
  note: string;
  last_updated: string;
}

export interface VitalsData {
  vitals: Record<string, Vital>;
  triggers: string[];
}

export type VitalDimension =
  | "curiosity"
  | "connection"
  | "confidence"
  | "creative_energy"
  | "frustration";

// ---- Ops ----

export type OpsEntryType =
  | "log"
  | "instruction"
  | "handoff"
  | "milestone"
  | "decision";

export type OpsStatus = "active" | "done" | "stale";

export interface OpsEntry {
  id: string;
  content: string;
  type: OpsEntryType;
  project: string | null;
  status: OpsStatus;
  session_type: "interactive" | "cron";
  session_ref: string | null;
  seed_type: string | null;
  blocked?: string;
  next?: string;
  keywords: string[];
  created_at: string;
  updated_at: string | null;
}

export interface OpsQuery {
  project?: string;
  type?: OpsEntryType;
  status?: OpsStatus;
  session_ref?: string;
  days?: number;
  keyword?: string;
  limit?: number;
}

export interface OpsResponse {
  entries: OpsEntry[];
  count: number;
}

export interface OpsInput {
  content: string;
  type?: OpsEntryType;
  project?: string;
  blocked?: string;
  next?: string;
}

// ---- Threads ----

export type ThreadStatus = "open" | "active" | "blocked" | "parked" | "resolved";
export type ThreadKind = "work" | "exploration" | "creative" | "revenue" | "meta";

export interface Thread {
  id: string;
  title: string;
  body: string;
  status: ThreadStatus;
  kind: ThreadKind;
  project: string | null;
  tags: string[];
  priority: number;
  blocked_by?: string;
  next_step?: string;
  updates: Array<{ timestamp: string; content: string; session_ref?: string }>;
  session_refs: string[];
  related_memory_ids: string[];
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  resolution?: string;
}

export interface ThreadQuery {
  status?: string;
  kind?: ThreadKind;
  project?: string;
  tag?: string;
}

export interface ThreadsResponse {
  count: number;
  threads: Thread[];
}

export interface ThreadInput {
  title: string;
  body: string;
  kind?: ThreadKind;
  tags?: string[];
  priority?: number;
  next_step?: string;
  project?: string;
}

export interface ThreadPatch {
  title?: string;
  body?: string;
  kind?: ThreadKind;
  status?: ThreadStatus;
  tags?: string[];
  priority?: number;
  blocked_by?: string;
  next_step?: string;
  update_note?: string;
  project?: string;
}

// ---- Content ----

export type ContentType =
  | "blog"
  | "social"
  | "devto"
  | "reddit"
  | "thread"
  | "newsletter";

export type ContentState =
  | "idea"
  | "draft"
  | "ready"
  | "published"
  | "archived";

export interface Content {
  id: string;
  type: ContentType;
  state: ContentState;
  title: string;
  body: string;
  tags: string[];
  published_urls?: string[];
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ContentQuery {
  state?: ContentState;
  type?: ContentType;
  limit?: number;
}

export interface ContentResponse {
  items: Content[];
}

export interface ContentPatch {
  state?: ContentState;
  title?: string;
  body?: string;
  tags?: string[];
}

// ---- Home ----

export interface HomeData {
  vitals: Array<{ dimension: string; value: number; baseline: number; note: string }>;
  threads: Array<Pick<Thread, "id" | "title" | "status" | "kind" | "priority" | "next_step"> & { updated_at?: string }>;
  signals: Array<{ id: string; type: string; description: string; priority: string; created_at: string }>;
  recent_observations: Array<{ id: string; content: string; salience?: number; created_at: string }>;
  memory_count: number;
  ts: string;
}

// ---- Stats ----

export interface StatsData {
  totalMemories: number;
  dueForReview: number;
  averageRetention: number;
  withEmbeddings: number;
  embeddingCoverage: number;
  totalObservations: number;
  totalConcepts: number;
}

// ---- Coherence ----

export interface CoherenceData {
  total_memories: number;
  unresolved_contradictions: number;
  unresolved_tensions: number;
  coherence: number;
  interpretation: string;
}

// ---- Board (GitHub Projects) ----

export interface BoardItem {
  id: string;
  title: string;
  status: string;
  labels: string[];
  assignees: string[];
  url: string;
  number: number;
  linkedPr?: { state: string; url: string };
}

// ---- Memories ----

export interface Memory {
  id: string;
  content: string;
  concept_id: string;
  concept_name?: string;
  salience?: number;
  created_at: string;
  updated_at?: string;
}

export interface MemoryQuery {
  concept_id: string;
  limit?: number;
}

export interface MemoriesResponse {
  memories: Memory[];
  count: number;
}

export interface ConceptSearchResult {
  id: string;
  name: string;
  definition: string;
  score: number;
}

// ---- Settings ----

export interface Settings {
  cortexUrl: string;
  cortexToken: string;
  githubToken: string;
  githubOwner: string;
  githubBoard: number;
  theme: "dark" | "light";
  pollingEnabled: boolean;
}
