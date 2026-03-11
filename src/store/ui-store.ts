import { create } from "zustand";
import { persist } from "zustand/middleware";

export type View = "home" | "board" | "ops" | "threads" | "content" | "explore" | "memory" | "finance" | "agents" | "ml" | "retrieval" | "settings";

interface UIState {
  // Navigation
  activeView: View;
  setActiveView: (view: View) => void;

  // Sidebar
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  // Command palette
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // Ops filters + view mode
  opsViewMode: "log" | "trace";
  setOpsViewMode: (mode: "log" | "trace") => void;
  opsFilter: {
    project?: string;
    type?: string;
    status?: string;
  };
  setOpsFilter: (filter: Partial<UIState["opsFilter"]>) => void;

  // Threads filters
  threadsFilter: {
    status?: string;
    kind?: string;
    project?: string;
  };
  setThreadsFilter: (filter: Partial<UIState["threadsFilter"]>) => void;

  // Board filters
  boardFilter: {
    status?: string;
  };
  setBoardFilter: (filter: Partial<UIState["boardFilter"]>) => void;

  // Content filters
  contentFilter: {
    state?: string;
    type?: string;
  };
  setContentFilter: (filter: Partial<UIState["contentFilter"]>) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      activeView: "home",
      setActiveView: (view) => set({ activeView: view }),

      sidebarCollapsed: false,
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      commandPaletteOpen: false,
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

      opsViewMode: "trace",
      setOpsViewMode: (mode) => set({ opsViewMode: mode }),
      opsFilter: {},
      setOpsFilter: (filter) =>
        set((state) => ({ opsFilter: { ...state.opsFilter, ...filter } })),

      threadsFilter: {},
      setThreadsFilter: (filter) =>
        set((state) => ({
          threadsFilter: { ...state.threadsFilter, ...filter },
        })),

      boardFilter: {},
      setBoardFilter: (filter) =>
        set((state) => ({
          boardFilter: { ...state.boardFilter, ...filter },
        })),

      contentFilter: {},
      setContentFilter: (filter) =>
        set((state) => ({
          contentFilter: { ...state.contentFilter, ...filter },
        })),
    }),
    {
      name: "fozikio-ui",
      partialize: (state) => ({
        activeView: state.activeView,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
