import { useState, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cortex, truncate } from "@/lib/cortex.ts";
import type { SearchResult } from "@/lib/cortex.ts";
import { useStore } from "@/lib/store.ts";

export function CommandBar() {
  const [input, setInput] = useState("");
  const [expandedResult, setExpandedResult] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const connected = useStore((s) => s.connected);
  const [searchOpen, setSearchOpenLocal] = useState(false);
  const setSearchOpen = setSearchOpenLocal;

  const isObserve = input.trimStart().startsWith("/o ");
  const searchText = isObserve ? "" : input.trim();

  // Live search — debounced via React Query
  const { data: searchData, isFetching } = useQuery({
    queryKey: ["search", searchText],
    queryFn: () => cortex.search(searchText, 12),
    enabled: searchText.length >= 2 && !isObserve,
    staleTime: 30_000,
  });

  const results = searchData?.results ?? [];
  const resultCount = searchData?.total ?? 0;
  const searchMs = searchData?.durationMs ?? 0;

  const observeMutation = useMutation({
    mutationFn: (text: string) => cortex.observe(text),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      setInput("");
      setSearchOpen(false);
    },
  });

  const handleSubmit = useCallback(() => {
    if (isObserve) {
      const content = input.trimStart().slice(3).trim();
      if (content) observeMutation.mutate(content);
    } else if (searchText.length >= 2) {
      setSearchOpen(true);
    }
  }, [input, isObserve, searchText, observeMutation, setSearchOpen]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
    if (e.key === "Escape") {
      setSearchOpen(false);
      setExpandedResult(null);
      inputRef.current?.blur();
    }
  }, [handleSubmit, setSearchOpen]);

  // Global keyboard shortcut: / to focus search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const showResults = searchOpen && results.length > 0;

  return (
    <div className="relative border-b border-border-subtle bg-surface-1 z-50">
      <div className="flex items-center gap-3 px-4 py-2.5">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${connected ? "bg-success" : "bg-danger"}`}
          title={connected ? "Connected" : "Disconnected"}
        />

        {isObserve && (
          <span className="text-[10px] font-mono uppercase tracking-widest text-accent bg-accent-soft px-1.5 py-0.5 rounded shrink-0">
            observe
          </span>
        )}

        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (!e.target.value.trimStart().startsWith("/o ") && e.target.value.trim().length >= 2) {
              setSearchOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && searchText.length >= 2 && setSearchOpen(true)}
          placeholder="Search memories… (/o to observe)"
          disabled={observeMutation.isPending}
          className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none font-mono"
        />

        {isFetching && (
          <span className="text-[10px] font-mono text-text-tertiary animate-pulse">searching…</span>
        )}

        <kbd className="text-[9px] font-mono text-text-tertiary bg-surface-2 px-1.5 py-0.5 rounded border border-border-subtle">/</kbd>
      </div>

      {/* Search results panel */}
      {showResults && (
        <div className="absolute inset-x-0 top-full border-b border-border bg-surface-1 shadow-2xl max-h-[70vh] overflow-y-auto">
          {/* Results header */}
          <div className="px-4 py-2 border-b border-border-subtle flex items-center justify-between sticky top-0 bg-surface-1/95 backdrop-blur-sm">
            <span className="text-[10px] font-mono text-text-tertiary">
              {resultCount} results in {searchMs}ms
            </span>
            <button
              onClick={() => { setSearchOpen(false); setExpandedResult(null); }}
              className="text-[10px] font-mono text-text-tertiary hover:text-text-primary transition-colors"
            >
              ESC to close
            </button>
          </div>

          {results.map((r) => (
            <SearchResultRow
              key={r.id}
              result={r}
              expanded={expandedResult === r.id}
              onToggle={() => setExpandedResult(expandedResult === r.id ? null : r.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Search result row with expandable detail ----

function SearchResultRow({ result: r, expanded, onToggle }: {
  result: SearchResult;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="w-full text-left px-4 py-3 hover:bg-surface-2/50 transition-colors border-b border-border-subtle last:border-0"
    >
      {/* Header */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded ${
          NODE_STYLE[r.nodeType] ?? "text-text-tertiary bg-surface-2"
        }`}>
          {r.nodeType}
        </span>
        <span className="text-[10px] font-mono text-accent tabular-nums">
          {Math.round(r.combinedScore * 100)}%
        </span>
        {r.tags?.filter((t) => t !== "undefined").map((tag) => (
          <span key={tag} className="text-[9px] font-mono text-text-tertiary bg-surface-2 px-1 py-0.5 rounded">
            {tag}
          </span>
        ))}
      </div>

      {/* Content preview / full */}
      <p className={`text-[12px] text-text-secondary mt-1.5 leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>
        {r.content && r.content !== "undefined" ? (expanded ? r.content : truncate(r.content, 200)) : "—"}
      </p>

      {/* Expanded detail */}
      {expanded && (
        <div className="mt-3 pt-2 border-t border-border-subtle grid grid-cols-3 gap-3">
          <ScoreBar label="Retention" value={r.retentionStrength} />
          <ScoreBar label="Storage" value={r.storageStrength} />
          <ScoreBar label="Retrieval" value={r.retrievalStrength} />
        </div>
      )}
    </button>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex justify-between mb-0.5">
        <span className="text-[9px] font-mono text-text-tertiary">{label}</span>
        <span className="text-[9px] font-mono text-text-tertiary tabular-nums">{pct}%</span>
      </div>
      <div className="h-1 bg-surface-0 rounded-full overflow-hidden">
        <div className="h-full bg-accent/60 rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const NODE_STYLE: Record<string, string> = {
  observation: "text-info bg-info/10",
  belief: "text-accent bg-accent-soft",
  value: "text-success bg-success/10",
  pattern: "text-warning bg-warning/10",
  insight: "text-text-secondary bg-surface-2",
  topic: "text-info bg-info/10",
  project: "text-success bg-success/10",
  entity: "text-warning bg-warning/10",
};
