// ============================================================================
// ExploreView — Interactive cortex query tool
// Search memories, explore graph neighbors, see retrieval results live
// ============================================================================

import { useState, useCallback, useRef, useEffect } from "react";
import { cn, timeAgo, truncate } from "@/lib/utils";
import { cortex } from "@/lib/cortex-client";
import {
  SystemCard,
  SystemCardHeader,
  SystemCardBody,
} from "@/components/ui/SystemCard";

// ---- Types ----

interface SearchResult {
  id: string;
  name: string;
  definition: string;
  score: number;
  category?: string;
  salience?: number;
}

interface Neighbor {
  id: string;
  name: string;
  definition: string;
  relation: string;
  weight: number;
}

interface HistoryEntry {
  query: string;
  resultCount: number;
  timestamp: number;
}

// ---- Score badge ----

function ScoreBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const color =
    pct >= 80
      ? "text-success bg-success/15"
      : pct >= 60
        ? "text-warning bg-warning/15"
        : "text-text-tertiary bg-surface-3";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-xs font-mono tabular-nums",
        color
      )}
    >
      {pct}%
    </span>
  );
}

// ---- Result card ----

function ResultCard({
  result,
  onExplore,
}: {
  result: SearchResult;
  onExplore: (id: string) => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface-2 p-3 space-y-2 transition-colors hover:border-border">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-text-primary">
              {result.name}
            </span>
            <ScoreBadge score={result.score} />
            {result.category && (
              <span className="text-xs font-mono text-text-tertiary bg-surface-3 rounded px-1.5 py-0.5">
                {result.category}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-text-secondary leading-relaxed">
            {result.definition}
          </p>
        </div>
        <button
          onClick={() => onExplore(result.id)}
          className={cn(
            "shrink-0 rounded-md border border-border px-2 py-1 text-xs",
            "text-text-secondary hover:text-accent hover:border-accent/40",
            "transition-colors"
          )}
          title="Explore neighbors"
        >
          Explore
        </button>
      </div>
    </div>
  );
}

// ---- Neighbor card ----

function NeighborCard({
  neighbor,
  onExplore,
}: {
  neighbor: Neighbor;
  onExplore: (id: string) => void;
}) {
  return (
    <div className="flex items-start gap-2 py-2 border-b border-border-subtle last:border-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-primary">{neighbor.name}</span>
          <span className="text-xs font-mono text-accent bg-accent-soft rounded px-1.5 py-0.5">
            {neighbor.relation}
          </span>
          <span className="text-xs font-mono text-text-tertiary tabular-nums">
            w:{neighbor.weight.toFixed(2)}
          </span>
        </div>
        {neighbor.definition && (
          <p className="mt-0.5 text-xs text-text-secondary">
            {truncate(neighbor.definition, 120)}
          </p>
        )}
      </div>
      <button
        onClick={() => onExplore(neighbor.id)}
        className="shrink-0 text-xs text-text-tertiary hover:text-accent transition-colors"
        title="Explore this node"
      >
        →
      </button>
    </div>
  );
}

// ---- Main view ----

export function ExploreView() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [neighbors, setNeighbors] = useState<Neighbor[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [selectedNodeName, setSelectedNodeName] = useState<string>("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingNeighbors, setLoadingNeighbors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearch = useCallback(
    async (searchQuery?: string) => {
      const q = (searchQuery ?? query).trim();
      if (!q) return;

      setSearching(true);
      setError(null);
      setSelectedNode(null);
      setNeighbors([]);

      try {
        const data = await cortex.search(q, 10);
        setResults(data.results);
        setHistory((prev) => [
          { query: q, resultCount: data.results.length, timestamp: Date.now() },
          ...prev.slice(0, 19),
        ]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Search failed"
        );
        setResults([]);
      }
      setSearching(false);
    },
    [query]
  );

  const handleExplore = useCallback(
    async (id: string) => {
      setLoadingNeighbors(true);
      setSelectedNode(id);
      setError(null);

      // Find the name from results or neighbors
      const fromResults = results.find((r) => r.id === id);
      const fromNeighbors = neighbors.find((n) => n.id === id);
      setSelectedNodeName(
        fromResults?.name ?? fromNeighbors?.name ?? id.slice(0, 8)
      );

      try {
        const data = await cortex.neighbors(id);
        setNeighbors(data.neighbors);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load neighbors"
        );
        setNeighbors([]);
      }
      setLoadingNeighbors(false);
    },
    [results, neighbors]
  );

  const handleHistoryClick = useCallback(
    (entry: HistoryEntry) => {
      setQuery(entry.query);
      handleSearch(entry.query);
    },
    [handleSearch]
  );

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Explore</h1>
        <p className="text-xs text-text-tertiary">
          Search cortex memory — semantic retrieval with graph exploration
        </p>
      </div>

      {/* Search bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search cortex memories..."
            className={cn(
              "w-full rounded-md border border-border bg-surface-1 pl-3 pr-10 py-2.5 text-sm",
              "text-text-primary placeholder:text-text-tertiary",
              "focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/30",
              "transition-colors font-mono"
            )}
          />
          {searching && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-text-tertiary animate-pulse">
              ...
            </span>
          )}
        </div>
        <button
          onClick={() => handleSearch()}
          disabled={searching || !query.trim()}
          className={cn(
            "rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white",
            "hover:bg-accent-hover transition-colors disabled:opacity-50"
          )}
        >
          Search
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* Main content: results + sidebar */}
      <div className="flex gap-4 flex-1 overflow-hidden min-h-0">
        {/* Results */}
        <div className="flex-1 overflow-auto space-y-2">
          {results.length > 0 && (
            <>
              <p className="text-xs text-text-tertiary font-mono">
                {results.length} result{results.length !== 1 ? "s" : ""}
              </p>
              {results.map((result) => (
                <ResultCard
                  key={result.id}
                  result={result}
                  onExplore={handleExplore}
                />
              ))}
            </>
          )}

          {!searching && results.length === 0 && query && (
            <div className="flex items-center justify-center py-16">
              <p className="text-sm text-text-tertiary">
                No results. Try a different query.
              </p>
            </div>
          )}

          {!query && results.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <p className="text-sm text-text-tertiary">
                Type a query to search cortex memory
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {[
                  "retrieval router accuracy",
                  "revenue strategy",
                  "cortex architecture",
                  "identity evolution",
                  "agent teams",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => {
                      setQuery(suggestion);
                      handleSearch(suggestion);
                    }}
                    className={cn(
                      "rounded-md border border-border px-3 py-1.5 text-xs",
                      "text-text-secondary hover:text-accent hover:border-accent/40",
                      "transition-colors font-mono"
                    )}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar: neighbors + history */}
        <div className="w-72 shrink-0 flex flex-col gap-3 overflow-auto">
          {/* Graph neighbors */}
          {selectedNode && (
            <SystemCard>
              <SystemCardHeader>
                Neighbors: {truncate(selectedNodeName, 20)}
              </SystemCardHeader>
              <SystemCardBody>
                {loadingNeighbors ? (
                  <p className="text-xs text-text-tertiary animate-pulse">
                    Loading graph...
                  </p>
                ) : neighbors.length === 0 ? (
                  <p className="text-xs text-text-tertiary">No neighbors found</p>
                ) : (
                  <div>
                    {neighbors.map((n) => (
                      <NeighborCard
                        key={n.id}
                        neighbor={n}
                        onExplore={handleExplore}
                      />
                    ))}
                  </div>
                )}
              </SystemCardBody>
            </SystemCard>
          )}

          {/* Query history */}
          {history.length > 0 && (
            <SystemCard>
              <SystemCardHeader>History</SystemCardHeader>
              <SystemCardBody>
                <div className="space-y-1">
                  {history.map((entry, i) => (
                    <button
                      key={`${entry.query}-${entry.timestamp}`}
                      onClick={() => handleHistoryClick(entry)}
                      className={cn(
                        "w-full text-left flex items-center gap-2 rounded px-2 py-1",
                        "text-xs hover:bg-surface-3 transition-colors",
                        i === 0
                          ? "text-text-secondary"
                          : "text-text-tertiary"
                      )}
                    >
                      <span className="flex-1 truncate font-mono">
                        {entry.query}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {entry.resultCount}
                      </span>
                    </button>
                  ))}
                </div>
              </SystemCardBody>
            </SystemCard>
          )}
        </div>
      </div>
    </div>
  );
}
