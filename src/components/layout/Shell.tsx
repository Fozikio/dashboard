import { useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { TitleBar } from "./TitleBar";
import { StatusBar } from "./StatusBar";
import { CommandPalette } from "@/components/command/CommandPalette";
import { HomeView } from "@/components/home/HomeView";
import { BoardView } from "@/components/board/BoardView";
import { OpsView } from "@/components/ops/OpsView";
import { ThreadsView } from "@/components/threads/ThreadsView";
import { ContentView } from "@/components/content/ContentView";
import { ExploreView } from "@/components/explore/ExploreView";
import { FinanceView } from "@/components/finance/FinanceView";
import { AgentsView } from "@/components/agents/AgentsView";
import { MemoryView } from "@/components/memory/MemoryView";
import { MLView } from "@/components/ml/MLView";
import { RetrievalView } from "@/components/retrieval/RetrievalView";
import { SettingsView } from "@/components/settings/SettingsView";
import { useUIStore } from "@/store/ui-store";
import type { View } from "@/store/ui-store";

const VIEW_COMPONENTS: Record<View, React.ComponentType> = {
  home: HomeView,
  board: BoardView,
  ops: OpsView,
  threads: ThreadsView,
  content: ContentView,
  explore: ExploreView,
  memory: MemoryView,
  finance: FinanceView,
  agents: AgentsView,
  ml: MLView,
  retrieval: RetrievalView,
  settings: SettingsView,
};

export function Shell() {
  const activeView = useUIStore((s) => s.activeView);
  const setActiveView = useUIStore((s) => s.setActiveView);
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Ctrl+K → command palette
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      // Number keys 1-5 for view switching (when not in an input)
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const viewMap: Record<string, View> = {
        "1": "home",
        "2": "board",
        "3": "ops",
        "4": "threads",
        "5": "content",
        "6": "explore",
        "7": "finance",
        "8": "agents",
        "9": "ml",
        "0": "settings",
      };
      if (viewMap[e.key]) {
        setActiveView(viewMap[e.key]);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setActiveView, setCommandPaletteOpen]);

  const ActiveComponent = VIEW_COMPONENTS[activeView];

  return (
    <div className="flex flex-col h-screen">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto bg-surface-0 p-6">
          <ActiveComponent />
        </main>
      </div>
      <StatusBar />
      <CommandPalette />
    </div>
  );
}
