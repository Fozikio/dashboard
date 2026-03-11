import { cn } from "@/lib/utils";
import { useUIStore, type View } from "@/store/ui-store";
import { VitalsWidget } from "@/components/vitals/VitalsWidget";

interface NavSection {
  label: string;
  items: Array<{ view: View; label: string; shortcut: string }>;
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: "Core",
    items: [
      { view: "home", label: "Home", shortcut: "1" },
      { view: "board", label: "Board", shortcut: "2" },
      { view: "ops", label: "Ops Log", shortcut: "3" },
      { view: "threads", label: "Threads", shortcut: "4" },
      { view: "content", label: "Content", shortcut: "5" },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { view: "explore", label: "Explore", shortcut: "6" },
      { view: "memory", label: "Memories", shortcut: "" },
      { view: "ml", label: "ML", shortcut: "9" },
      { view: "retrieval", label: "Retrieval", shortcut: "" },
    ],
  },
  {
    label: "Operations",
    items: [
      { view: "finance", label: "Finance", shortcut: "7" },
      { view: "agents", label: "Agents", shortcut: "8" },
    ],
  },
];

function NavButton({
  view,
  label,
  shortcut,
  active,
  collapsed,
  onClick,
}: {
  view: View;
  label: string;
  shortcut: string;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-1.5 text-sm transition-colors w-full",
        "hover:bg-surface-2",
        active ? "bg-surface-2 text-text-primary" : "text-text-secondary"
      )}
      title={collapsed ? `${label}${shortcut ? ` (${shortcut})` : ""}` : undefined}
    >
      {collapsed ? (
        <span className="mx-auto text-xs font-mono tabular-nums">
          {shortcut || label[0]}
        </span>
      ) : (
        <>
          <span>{label}</span>
          {shortcut && (
            <span className="ml-auto text-xs text-text-tertiary font-mono">
              {shortcut}
            </span>
          )}
        </>
      )}
    </button>
  );
}

export function Sidebar() {
  const activeView = useUIStore((s) => s.activeView);
  const setActiveView = useUIStore((s) => s.setActiveView);
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  return (
    <aside
      className={cn(
        "flex flex-col justify-between border-r border-border-subtle bg-surface-1 transition-all overflow-y-auto",
        collapsed ? "w-12" : "w-48"
      )}
      style={{ transitionTimingFunction: "var(--ease-out-expo)", transitionDuration: "var(--duration-normal)" }}
    >
      <div>
        {/* Collapse toggle */}
        <div className="flex items-center justify-end p-2 pb-0">
          <button
            onClick={toggleSidebar}
            className="rounded-md p-1 text-text-tertiary hover:text-text-secondary hover:bg-surface-2 transition-colors"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              className={cn("transition-transform", collapsed && "rotate-180")}
            >
              <path
                d="M9 3L5 7L9 11"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Nav sections */}
        <nav className="flex flex-col gap-1 p-2">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <p className="text-[0.6rem] font-mono uppercase tracking-[0.1em] text-text-tertiary px-3 pt-2 pb-1">
                  {section.label}
                </p>
              )}
              {collapsed && <div className="h-px bg-border-subtle mx-1 my-1" />}
              <div className="flex flex-col gap-0.5">
                {section.items.map(({ view, label, shortcut }) => (
                  <NavButton
                    key={view}
                    view={view}
                    label={label}
                    shortcut={shortcut}
                    active={activeView === view}
                    collapsed={collapsed}
                    onClick={() => setActiveView(view)}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom section — settings + vitals */}
      <div className="border-t border-border-subtle">
        <div className="p-2 pb-0">
          <NavButton
            view="settings"
            label="Settings"
            shortcut="0"
            active={activeView === "settings"}
            collapsed={collapsed}
            onClick={() => setActiveView("settings")}
          />
        </div>
        <div className="p-2">
          {!collapsed ? (
            <VitalsWidget />
          ) : (
            <p className="text-xs text-text-tertiary text-center py-1">V</p>
          )}
        </div>
      </div>
    </aside>
  );
}
