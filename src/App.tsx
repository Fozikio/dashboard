import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex.ts";
import { useStore } from "@/lib/store.ts";
import { Dashboard } from "@/components/Dashboard.tsx";
import { StatusBar } from "@/components/StatusBar.tsx";

export function App() {
  const setConnected = useStore((s) => s.setConnected);

  const { data: health } = useQuery({
    queryKey: ["health"],
    queryFn: cortex.health,
    refetchInterval: 30_000,
    retry: 2,
  });

  useEffect(() => {
    setConnected(!!health?.status);
  }, [health, setConnected]);

  return (
    <div className="h-screen flex flex-col bg-surface-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <Dashboard />
      </div>
      <StatusBar />
    </div>
  );
}
