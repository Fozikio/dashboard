import { useQuery } from "@tanstack/react-query";
import { cortex } from "@/lib/cortex-client";
import { SystemBadge } from "@/components/ui/SystemBadge";

export function StatusBar() {
  const { data: stats, error } = useQuery({
    queryKey: ["stats"],
    queryFn: cortex.stats,
    refetchInterval: 60_000,
    retry: 1,
  });

  const isConnected = !error;

  return (
    <footer className="flex items-center justify-between h-7 px-4 border-t border-border-subtle bg-surface-0 text-xs font-mono text-text-tertiary">
      <div className="flex items-center gap-3">
        <SystemBadge variant={isConnected ? "live" : "danger"} dot>
          {isConnected ? "Cortex" : "Offline"}
        </SystemBadge>
        {stats && (
          <>
            <span className="tabular-nums">{stats.totalMemories} memories</span>
            <span className="text-border">|</span>
            <span className="tabular-nums">{stats.totalObservations} obs</span>
          </>
        )}
      </div>
      <span className="text-text-tertiary tracking-wider uppercase text-[0.6rem]">
        Fozikio Dashboard
      </span>
    </footer>
  );
}
