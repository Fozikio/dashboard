import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";

export function StatusBar() {
  const { data: stats, error } = useQuery({
    queryKey: ["stats"],
    queryFn: cortex.stats,
    refetchInterval: 60_000,
    retry: 1,
  });

  const isConnected = !error;

  return (
    <footer className="flex items-center justify-between h-7 px-4 border-t border-border-subtle bg-surface-1 text-xs text-text-tertiary">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5">
          <span
            className={`inline-block w-1.5 h-1.5 rounded-full ${
              isConnected ? "bg-success" : "bg-danger"
            }`}
          />
          {isConnected ? "Connected" : "Offline"}
        </span>
        {stats && (
          <>
            <span className="font-mono tabular-nums">
              {stats.totalMemories} memories
            </span>
            <span className="font-mono tabular-nums">
              {stats.totalObservations} observations
            </span>
          </>
        )}
      </div>
      <div className="font-mono tabular-nums">
        Fozikio Dashboard
      </div>
    </footer>
  );
}
