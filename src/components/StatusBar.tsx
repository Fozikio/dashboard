import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex.ts";
import { useStore } from "@/lib/store.ts";

export function StatusBar() {
  const connected = useStore((s) => s.connected);

  const { data: health } = useQuery({
    queryKey: ["health"],
    queryFn: cortex.health,
    refetchInterval: 30_000,
    retry: 1,
  });

  const { data: stats } = useQuery({
    queryKey: ["stats"],
    queryFn: cortex.stats,
    refetchInterval: 30_000,
    retry: 1,
    enabled: connected,
  });

  return (
    <div className="flex items-center gap-4 px-4 py-1.5 border-t border-border-subtle bg-surface-1 text-[10px] font-mono text-text-tertiary select-none">
      <div className="flex items-center gap-1.5">
        <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-success" : "bg-danger"}`} />
        <span>{connected ? "connected" : "disconnected"}</span>
      </div>

      {health?.version && <span>v{health.version}</span>}
      {health?.tools != null && <span>{health.tools} tools</span>}

      <div className="flex-1" />

      {stats && (
        <>
          <span>{stats.totalMemories} memories</span>
          <span>{stats.totalConcepts} concepts</span>
          <span>{Math.round(stats.averageRetention * 100)}% retention</span>
        </>
      )}
    </div>
  );
}
