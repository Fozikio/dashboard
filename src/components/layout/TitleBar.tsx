import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";
import { useUIStore } from "@/store/ui-store";
import { SystemBadge } from "@/components/ui/SystemBadge";

export function TitleBar() {
  const activeView = useUIStore((s) => s.activeView);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const { error: statsError } = useQuery({
    queryKey: ["stats"],
    queryFn: cortex.stats,
    refetchInterval: 60_000,
    retry: 1,
  });
  const isConnected = !statsError;

  const titles: Record<string, string> = {
    home: "Overview",
    board: "Project Board",
    ops: "Ops Log",
    threads: "Threads",
    content: "Content",
    explore: "Explore",
    memory: "Memories",
    finance: "Finance",
    agents: "Agents",
    ml: "ML & Memory",
    retrieval: "Retrieval Audit",
    settings: "Settings",
  };

  return (
    <header className="flex items-center justify-between h-12 px-4 border-b border-border-subtle bg-surface-1">
      <div className="flex items-center gap-3">
        {/* Sidebar toggle */}
        <button
          onClick={toggleSidebar}
          className="text-text-secondary hover:text-text-primary transition-colors p-1 rounded hover:bg-surface-2"
          title="Toggle sidebar (Ctrl+B)"
          aria-label="Toggle sidebar"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        {/* Logo + title */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-accent tracking-wider">FZK</span>
          <span className="text-border-subtle">|</span>
          <h1 className="text-sm font-semibold text-text-primary">
            {titles[activeView] ?? "Fozikio"}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Connection status */}
        <SystemBadge variant={isConnected ? "live" : "danger"} dot>
          {isConnected ? "Live" : "Offline"}
        </SystemBadge>

        {/* Command palette trigger */}
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="flex items-center gap-2 rounded-md border border-border-subtle px-3 py-1 text-xs text-text-tertiary hover:text-text-secondary hover:border-border transition-colors"
        >
          <span>Search / Command</span>
          <kbd className="font-mono text-[10px] bg-surface-2 px-1.5 py-0.5 rounded border border-border-subtle">
            Ctrl+K
          </kbd>
        </button>
      </div>
    </header>
  );
}
