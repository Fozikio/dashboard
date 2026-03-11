// ============================================================================
// CommandPalette — Ctrl+K quick navigation and cortex search
// ============================================================================

import { useState, useEffect, useCallback } from "react";
import { Command } from "cmdk";
import { cn } from "@/lib/utils";
import { useUIStore, type View } from "@/store/ui-store";
import { cortex } from "@/lib/cortex-client";

// ---- Nav items ----

const NAV_COMMANDS: Array<{ view: View; label: string; shortcut: string; description: string }> = [
  { view: "home", label: "Home", shortcut: "1", description: "Overview dashboard" },
  { view: "board", label: "Board", shortcut: "2", description: "Project board" },
  { view: "ops", label: "Ops Log", shortcut: "3", description: "Operational log entries" },
  { view: "threads", label: "Threads", shortcut: "4", description: "Thought threads" },
  { view: "content", label: "Content", shortcut: "5", description: "Content pipeline" },
  { view: "explore", label: "Explore", shortcut: "6", description: "Search cortex memory" },
  { view: "memory", label: "Memories", shortcut: "", description: "Browse and inspect all memories" },
  { view: "finance", label: "Finance", shortcut: "7", description: "Cost tracking and revenue" },
  { view: "agents", label: "Agents", shortcut: "8", description: "Agent session telemetry" },
  { view: "ml", label: "ML & Memory", shortcut: "9", description: "ML metrics and memory health" },
  { view: "retrieval", label: "Retrieval Audit", shortcut: "", description: "Routing accuracy and retry patterns" },
  { view: "settings", label: "Settings", shortcut: "0", description: "Dashboard configuration" },
];

// ---- Search result type ----

interface SearchResult {
  id: string;
  name: string;
  definition: string;
  score: number;
}

// ---- Main component ----

export function CommandPalette() {
  const open = useUIStore((s) => s.commandPaletteOpen);
  const setOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const setActiveView = useUIStore((s) => s.setActiveView);

  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setSearch("");
      setSearchResults([]);
    }
  }, [open]);

  // Debounced cortex search
  useEffect(() => {
    if (search.length < 3) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await cortex.search(search, 5);
        setSearchResults(data.results);
      } catch {
        setSearchResults([]);
      }
      setSearching(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  const navigateTo = useCallback(
    (view: View) => {
      setActiveView(view);
      setOpen(false);
    },
    [setActiveView, setOpen]
  );

  const openExploreWith = useCallback(
    (query: string) => {
      setActiveView("explore");
      setOpen(false);
      // The ExploreView will pick up from here — for now just navigate
    },
    [setActiveView, setOpen]
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />

      {/* Dialog */}
      <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-full max-w-lg">
        <Command
          className={cn(
            "rounded-lg border border-border bg-surface-1 shadow-2xl overflow-hidden",
            "font-mono text-sm"
          )}
          label="Command palette"
          shouldFilter={true}
        >
          {/* Input */}
          <div className="flex items-center border-b border-border-subtle px-4">
            <span className="text-text-tertiary mr-2 text-xs">→</span>
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="Navigate, search cortex..."
              className={cn(
                "flex-1 bg-transparent py-3 text-sm text-text-primary",
                "placeholder:text-text-tertiary outline-none"
              )}
            />
            {searching && (
              <span className="text-xs text-text-tertiary animate-pulse">searching...</span>
            )}
            <kbd
              className="ml-2 text-[10px] text-text-tertiary bg-surface-2 px-1.5 py-0.5 rounded border border-border-subtle cursor-pointer"
              onClick={() => setOpen(false)}
            >
              ESC
            </kbd>
          </div>

          {/* Results */}
          <Command.List className="max-h-80 overflow-auto p-2">
            <Command.Empty className="px-4 py-8 text-center text-xs text-text-tertiary">
              No results found.
            </Command.Empty>

            {/* Navigation group */}
            <Command.Group heading="Navigate" className="mb-2">
              {NAV_COMMANDS.map((cmd) => (
                <Command.Item
                  key={cmd.view}
                  value={`${cmd.label} ${cmd.description}`}
                  onSelect={() => navigateTo(cmd.view)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 cursor-pointer",
                    "text-text-secondary hover:bg-surface-2 hover:text-text-primary",
                    "data-[selected=true]:bg-surface-2 data-[selected=true]:text-text-primary",
                    "transition-colors"
                  )}
                >
                  <span className="text-xs text-text-tertiary font-mono w-4 text-center">
                    {cmd.shortcut}
                  </span>
                  <span className="text-sm">{cmd.label}</span>
                  <span className="ml-auto text-xs text-text-tertiary">
                    {cmd.description}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            {/* Cortex search results */}
            {searchResults.length > 0 && (
              <Command.Group heading="Cortex Memory" className="mt-2">
                {searchResults.map((result) => (
                  <Command.Item
                    key={result.id}
                    value={`cortex ${result.name} ${result.definition}`}
                    onSelect={() => openExploreWith(result.name)}
                    className={cn(
                      "flex flex-col gap-0.5 rounded-md px-3 py-2 cursor-pointer",
                      "text-text-secondary hover:bg-surface-2 hover:text-text-primary",
                      "data-[selected=true]:bg-surface-2 data-[selected=true]:text-text-primary",
                      "transition-colors"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-text-primary">{result.name}</span>
                      <span className="text-xs font-mono text-accent tabular-nums">
                        {Math.round(result.score * 100)}%
                      </span>
                    </div>
                    <span className="text-xs text-text-tertiary truncate">
                      {result.definition}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
