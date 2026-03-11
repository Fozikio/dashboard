import { cn } from "@/lib/utils";
import { useUIStore, type View } from "@/store/ui-store";
import { VitalsWidget } from "@/components/vitals/VitalsWidget";

const NAV_ITEMS: Array<{ view: View; label: string; shortcut: string }> = [
  { view: "home", label: "Home", shortcut: "1" },
  { view: "board", label: "Board", shortcut: "2" },
  { view: "ops", label: "Ops Log", shortcut: "3" },
  { view: "threads", label: "Threads", shortcut: "4" },
  { view: "content", label: "Content", shortcut: "5" },
];

export function Sidebar() {
  const activeView = useUIStore((s) => s.activeView);
  const setActiveView = useUIStore((s) => s.setActiveView);
  const collapsed = useUIStore((s) => s.sidebarCollapsed);

  return (
    <aside
      className={cn(
        "flex flex-col justify-between border-r border-border-subtle bg-surface-1 transition-all",
        collapsed ? "w-12" : "w-48"
      )}
      style={{ transitionTimingFunction: "var(--ease-out-expo)", transitionDuration: "var(--duration-normal)" }}
    >
      {/* Nav */}
      <nav className="flex flex-col gap-0.5 p-2">
        {NAV_ITEMS.map(({ view, label, shortcut }) => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              "hover:bg-surface-2",
              activeView === view
                ? "bg-surface-2 text-text-primary"
                : "text-text-secondary"
            )}
            title={collapsed ? `${label} (${shortcut})` : undefined}
          >
            {!collapsed && <span>{label}</span>}
            {!collapsed && (
              <span className="ml-auto text-xs text-text-tertiary font-mono">
                {shortcut}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Vitals widget — always visible at sidebar bottom */}
      <div className="p-2 border-t border-border-subtle">
        {!collapsed ? (
          <VitalsWidget />
        ) : (
          <p className="text-xs text-text-tertiary text-center py-1">V</p>
        )}
      </div>
    </aside>
  );
}
