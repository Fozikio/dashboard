// ============================================================================
// VitalsWidget — Compact sidebar widget showing 5 vital dimensions as SVG arcs
// ============================================================================

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useVitals } from "@/hooks/use-vitals";
import type { VitalDimension } from "@/types";

// ---- Constants ----

const DIMENSIONS: Array<{ key: VitalDimension; label: string; inverted: boolean }> = [
  { key: "curiosity", label: "CUR", inverted: false },
  { key: "connection", label: "CON", inverted: false },
  { key: "confidence", label: "CNF", inverted: false },
  { key: "creative_energy", label: "CRE", inverted: false },
  { key: "frustration", label: "FRU", inverted: true }, // high frustration = bad
];

// ---- Helpers ----

/**
 * Returns an OKLCH color string for a vital value.
 * inverted=true means high value is bad (frustration).
 */
function vitalColor(value: number, inverted: boolean): string {
  const effective = inverted ? 1 - value : value;
  if (effective > 0.6) return "oklch(0.60 0.15 155)"; // success green
  if (effective >= 0.4) return "oklch(0.65 0.15 75)"; // warning amber
  return "oklch(0.55 0.15 25)"; // danger red
}

// ---- SVG arc gauge ----

interface VitalArcProps {
  value: number;
  color: string;
}

function VitalArc({ value, color }: VitalArcProps) {
  const radius = 12;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(1, value)));

  return (
    <svg width={32} height={32} viewBox="0 0 32 32" aria-hidden>
      {/* Track */}
      <circle
        cx={16}
        cy={16}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        className="text-surface-3"
      />
      {/* Fill */}
      <circle
        cx={16}
        cy={16}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 16 16)"
        style={{ transition: "stroke-dashoffset 0.4s ease" }}
      />
    </svg>
  );
}

// ---- Single vital row ----

interface VitalRowProps {
  dimensionKey: VitalDimension;
  label: string;
  inverted: boolean;
}

function VitalRow({ dimensionKey, label, inverted }: VitalRowProps) {
  const [expanded, setExpanded] = useState(false);
  const { data } = useVitals();

  const vital = data?.vitals[dimensionKey];
  const value = vital?.value ?? 0;
  const color = vitalColor(value, inverted);

  return (
    <div>
      <button
        onClick={() => vital?.note && setExpanded((v) => !v)}
        className={cn(
          "w-full flex items-center gap-2 py-1",
          vital?.note ? "cursor-pointer" : "cursor-default"
        )}
        aria-expanded={expanded}
        title={vital?.note ?? label}
      >
        {/* Arc gauge */}
        <VitalArc value={value} color={color} />

        {/* Label + value */}
        <span className="font-mono text-xs text-text-tertiary w-7 shrink-0 tabular-nums">
          {label}
        </span>
        <span
          className="font-mono text-xs tabular-nums ml-auto"
          style={{ color }}
        >
          {value.toFixed(1)}
        </span>
      </button>

      {/* Expanded note */}
      {expanded && vital?.note && (
        <p className="text-xs text-text-secondary leading-snug px-1 pb-1 -mt-0.5">
          {vital.note}
        </p>
      )}
    </div>
  );
}

// ---- Widget ----

export function VitalsWidget() {
  const { data, isLoading, isError } = useVitals();

  if (isLoading) {
    return (
      <div className="px-3 py-2">
        <p className="text-xs text-text-tertiary">Loading vitals...</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="px-3 py-2">
        <p className="text-xs text-danger">Vitals unavailable</p>
      </div>
    );
  }

  return (
    <div className="px-3 py-1">
      {DIMENSIONS.map(({ key, label, inverted }) => (
        <VitalRow
          key={key}
          dimensionKey={key}
          label={label}
          inverted={inverted}
        />
      ))}
    </div>
  );
}
