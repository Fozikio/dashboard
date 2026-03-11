import { useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { TitleBar } from "./TitleBar";
import { StatusBar } from "./StatusBar";
import { HomeView } from "@/components/home/HomeView";
import { BoardView } from "@/components/board/BoardView";
import { OpsView } from "@/components/ops/OpsView";
import { ThreadsView } from "@/components/threads/ThreadsView";
import { ContentView } from "@/components/content/ContentView";
import { useUIStore } from "@/store/ui-store";
import type { View } from "@/store/ui-store";

const VIEW_COMPONENTS: Record<View, React.ComponentType> = {
  home: HomeView,
  board: BoardView,
  ops: OpsView,
  threads: ThreadsView,
  content: ContentView,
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
    </div>
  );
}
