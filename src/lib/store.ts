import { create } from "zustand";

interface AppState {
  connected: boolean;
  setConnected: (v: boolean) => void;

  // Expanded items
  expandedId: string | null;
  toggleExpanded: (id: string) => void;

  // Memory browser filter
  memoryCategory: string;
  setMemoryCategory: (c: string) => void;

  // Active tab in concepts
  conceptCategory: string;
  setConceptCategory: (c: string) => void;
}

export const useStore = create<AppState>()((set, get) => ({
  connected: false,
  setConnected: (v) => set({ connected: v }),

  expandedId: null,
  toggleExpanded: (id) => set({ expandedId: get().expandedId === id ? null : id }),

  memoryCategory: "all",
  setMemoryCategory: (c) => set({ memoryCategory: c }),

  conceptCategory: "all",
  setConceptCategory: (c) => set({ conceptCategory: c }),
}));
