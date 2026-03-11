// ============================================================================
// ActivityHeatmap — 30-day ops activity grid (inspired by OpenClaw dashboards)
// ============================================================================

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import type { OpsEntry } from "@/types";

interface ActivityHeatmapProps {
  entries: OpsEntry[];
  days?: number;
}

function getIntensity(count: number, max: number): string {
  if (count === 0) return "bg-surface-2";
  const ratio = count / max;
  if (ratio > 0.75) return "bg-accent";
  if (ratio > 0.5) return "bg-accent/70";
  if (ratio > 0.25) return "bg-accent/40";
  return "bg-accent/20";
}

export function ActivityHeatmap({ entries, days = 30 }: ActivityHeatmapProps) {
  const { grid, maxCount } = useMemo(() => {
    // Build a map of date -> count
    const counts = new Map<string, number>();
    for (const entry of entries) {
      const day = entry.created_at.split("T")[0];
      if (day) counts.set(day, (counts.get(day) ?? 0) + 1);
    }

    // Generate last N days
    const today = new Date();
    const cells: Array<{ date: string; label: string; count: number }> = [];
    let max = 1;

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      const count = counts.get(key) ?? 0;
      if (count > max) max = count;
      cells.push({
        date: key,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count,
      });
    }

    return { grid: cells, maxCount: max };
  }, [entries, days]);

  // Group into weeks (rows of 7)
  const weeks: typeof grid[] = [];
  for (let i = 0; i < grid.length; i += 7) {
    weeks.push(grid.slice(i, i + 7));
  }

  const totalEntries = grid.reduce((sum, d) => sum + d.count, 0);
  const activeDays = grid.filter((d) => d.count > 0).length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] text-text-tertiary uppercase tracking-wider">
          {days}d Activity
        </span>
        <span className="font-mono text-[10px] text-text-tertiary tabular-nums">
          {totalEntries} entries · {activeDays} active days
        </span>
      </div>
      <div className="flex gap-0.5">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-0.5">
            {week.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.label}: ${cell.count} entries`}
                className={cn(
                  "w-3 h-3 rounded-[1px] transition-colors",
                  getIntensity(cell.count, maxCount)
                )}
              />
            ))}
          </div>
        ))}
      </div>
      {/* Legend */}
      <div className="flex items-center gap-1 justify-end">
        <span className="text-[9px] text-text-tertiary font-mono">Less</span>
        <div className="w-3 h-3 rounded-[1px] bg-surface-2" />
        <div className="w-3 h-3 rounded-[1px] bg-accent/20" />
        <div className="w-3 h-3 rounded-[1px] bg-accent/40" />
        <div className="w-3 h-3 rounded-[1px] bg-accent/70" />
        <div className="w-3 h-3 rounded-[1px] bg-accent" />
        <span className="text-[9px] text-text-tertiary font-mono">More</span>
      </div>
    </div>
  );
}
