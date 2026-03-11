import { useUIStore } from "@/store/ui-store";

export function TitleBar() {
  const activeView = useUIStore((s) => s.activeView);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);

  const titles: Record<string, string> = {
    home: "Overview",
    board: "Project Board",
    ops: "Ops Log",
    threads: "Threads",
    content: "Content",
  };

  return (
    <header className="flex items-center justify-between h-12 px-4 border-b border-border-subtle bg-surface-1">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="text-text-secondary hover:text-text-primary transition-colors text-sm"
          title="Toggle sidebar"
        >
          &#9776;
        </button>
        <h1 className="text-sm font-semibold text-text-primary">
          {titles[activeView] ?? "Fozikio"}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="flex items-center gap-2 rounded-md border border-border px-3 py-1 text-xs text-text-tertiary hover:text-text-secondary hover:border-border transition-colors"
        >
          <span>Search / Command</span>
          <kbd className="font-mono text-[10px] bg-surface-2 px-1.5 py-0.5 rounded">
            Ctrl+K
          </kbd>
        </button>
      </div>
    </header>
  );
}
