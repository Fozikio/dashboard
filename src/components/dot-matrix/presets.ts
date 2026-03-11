// ============================================================================
// DotMatrix value function presets
//
// Each preset is a factory that returns a ValueFunction (nx, ny, time) → [0, 1].
// These cover the 4 primary use cases: background textures, chart visualizations,
// vitals gauge arcs, and decorative patterns.
// ============================================================================

import type { ValueFunction } from "./DotMatrix";

// ---- Background textures ----

/** Subtle noise texture — good behind cards. Intensity controls overall opacity. */
export function backgroundTexture(intensity: number = 0.15): ValueFunction {
  return (nx, ny) => {
    // Pseudo-random hash from position (deterministic, no Math.random)
    const hash = Math.sin(nx * 127.1 + ny * 311.7) * 43758.5453;
    const noise = hash - Math.floor(hash);
    return noise * intensity;
  };
}

/** Radial vignette — fades from center outward. Great for hero sections. */
export function radialVignette(intensity: number = 0.4): ValueFunction {
  return (nx, ny) => {
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.sqrt(dx * dx + dy * dy) * 2; // 0 at center, ~1.4 at corners
    return Math.max(0, 1 - dist) * intensity;
  };
}

/** Gradient sweep — left to right fade, good for section dividers */
export function gradientSweep(
  direction: "left" | "right" | "top" | "bottom" = "right",
  intensity: number = 0.5
): ValueFunction {
  return (nx, ny) => {
    switch (direction) {
      case "right": return nx * intensity;
      case "left": return (1 - nx) * intensity;
      case "bottom": return ny * intensity;
      case "top": return (1 - ny) * intensity;
    }
  };
}

// ---- Chart visualizations ----

/**
 * Bar chart rendered as dot density.
 * Each bar is a column region where dots are filled from bottom up.
 */
export function barChart(
  values: number[],
  gap: number = 0.08
): ValueFunction {
  const count = values.length;
  if (count === 0) return () => 0;

  const barWidth = (1 - gap * (count + 1)) / count;

  return (nx, ny) => {
    // Which bar are we in?
    for (let i = 0; i < count; i++) {
      const barStart = gap + i * (barWidth + gap);
      const barEnd = barStart + barWidth;

      if (nx >= barStart && nx <= barEnd) {
        // Fill from bottom (ny=1) upward
        const fillHeight = values[i];
        return (1 - ny) <= fillHeight ? 1 : 0;
      }
    }
    return 0;
  };
}

/**
 * Area/line chart as dot density — smooth curve with fill below.
 */
export function areaChart(
  values: number[],
  fillBelow: boolean = true
): ValueFunction {
  if (values.length === 0) return () => 0;

  return (nx, ny) => {
    // Interpolate value at this x position
    const idx = nx * (values.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.min(lo + 1, values.length - 1);
    const t = idx - lo;
    const interpolated = values[lo] * (1 - t) + values[hi] * t;

    // ny is 0 at top, 1 at bottom. Chart value maps to height from bottom.
    const chartY = 1 - interpolated;

    if (fillBelow) {
      return ny >= chartY ? 1 : 0;
    }
    // Line only — thin band around the curve
    return Math.abs(ny - chartY) < 0.04 ? 1 : 0;
  };
}

// ---- Vitals gauge arcs ----

/**
 * Arc gauge — renders a circular progress arc as dots.
 * value: 0-1 fill amount, startAngle/endAngle in degrees.
 */
export function arcGauge(
  progress: number,
  options: {
    startAngle?: number;
    endAngle?: number;
    thickness?: number;
    centerX?: number;
    centerY?: number;
    radius?: number;
  } = {}
): ValueFunction {
  const {
    startAngle = -225,
    endAngle = 45,
    thickness = 0.12,
    centerX = 0.5,
    centerY = 0.5,
    radius = 0.35,
  } = options;

  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;
  const totalArc = endRad - startRad;
  const fillEnd = startRad + totalArc * Math.max(0, Math.min(1, progress));

  return (nx, ny) => {
    const dx = nx - centerX;
    const dy = ny - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Are we on the arc ring?
    if (Math.abs(dist - radius) > thickness) return 0;

    // What angle are we at?
    let angle = Math.atan2(dy, dx);
    // Normalize angle relative to start
    while (angle < startRad) angle += Math.PI * 2;
    while (angle > startRad + Math.PI * 2) angle -= Math.PI * 2;

    if (angle >= startRad && angle <= fillEnd) return 1;

    // Track (unfilled) at reduced intensity
    if (angle >= startRad && angle <= endRad) return 0.15;

    return 0;
  };
}

// ---- Decorative ----

/**
 * Organic flow field — sine-based interference pattern.
 * Creates a flowing, living texture that works with pulse animation.
 */
export function flowField(
  scale: number = 4,
  intensity: number = 0.6
): ValueFunction {
  return (nx, ny, time) => {
    const x = nx * scale;
    const y = ny * scale;
    const v =
      Math.sin(x * 1.5 + time * 0.3) *
      Math.cos(y * 2.0 - time * 0.2) *
      0.5 +
      0.5;
    return v * intensity;
  };
}

/**
 * Moiré interference — overlapping circular wave patterns.
 * Two offset wave sources create interference bands.
 */
export function moire(
  intensity: number = 0.7,
  scale: number = 20
): ValueFunction {
  return (nx, ny, time) => {
    // Two offset wave sources
    const d1 = Math.sqrt((nx - 0.3) ** 2 + (ny - 0.5) ** 2);
    const d2 = Math.sqrt((nx - 0.7) ** 2 + (ny - 0.5) ** 2);
    const wave1 = Math.sin(d1 * scale + time * 0.4) * 0.5 + 0.5;
    const wave2 = Math.sin(d2 * scale - time * 0.3) * 0.5 + 0.5;
    // Interference: multiply creates the moiré bands
    return wave1 * wave2 * intensity;
  };
}

/**
 * Noise field — smooth 2D noise for organic, cloud-like patterns.
 * Drifts over time for a living feel.
 */
export function noiseField(
  scale: number = 3,
  intensity: number = 0.6
): ValueFunction {
  // Simple value noise (same as DotMatrix.tsx's noise2d)
  const hash = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    return hash(ix, iy) * (1 - sx) * (1 - sy)
      + hash(ix + 1, iy) * sx * (1 - sy)
      + hash(ix, iy + 1) * (1 - sx) * sy
      + hash(ix + 1, iy + 1) * sx * sy;
  };

  return (nx, ny, time) => {
    // Layer two noise octaves for richer texture
    const n1 = noise(nx * scale + time * 0.1, ny * scale + time * 0.07);
    const n2 = noise(nx * scale * 2.3 - time * 0.05, ny * scale * 2.3 + time * 0.08) * 0.5;
    return Math.min(1, (n1 + n2) * intensity);
  };
}

/**
 * Coherence orbit — visualizes a value as concentric ring density.
 * Higher values = denser, brighter rings. Center shows the score.
 */
export function coherenceOrbit(
  value: number,
  options: { centerX?: number; centerY?: number; rings?: number } = {}
): ValueFunction {
  const { centerX = 0.5, centerY = 0.5, rings = 5 } = options;
  const clamped = Math.max(0, Math.min(1, value));

  return (nx, ny, time) => {
    const dx = nx - centerX;
    const dy = ny - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Concentric rings with time-based rotation
    const ringPhase = dist * rings * Math.PI * 2 + time * 0.3;
    const ringVal = Math.sin(ringPhase) * 0.5 + 0.5;

    // Fade intensity based on distance and coherence value
    const distFade = Math.max(0, 1 - dist * 2.2);
    const coherenceMod = 0.2 + clamped * 0.8; // low coherence = dim

    return ringVal * distFade * coherenceMod;
  };
}

/**
 * Data pulse — dots ripple outward from a point, intensity = data value.
 * Good for showing "life" / activity level.
 */
export function dataPulse(
  activity: number,
  options: { originX?: number; originY?: number } = {}
): ValueFunction {
  const { originX = 0.5, originY = 0.5 } = options;
  const clamped = Math.max(0, Math.min(1, activity));

  return (nx, ny, time) => {
    const dx = nx - originX;
    const dy = ny - originY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Outward ripple
    const ripple = Math.sin(dist * 12 - time * 1.5) * 0.5 + 0.5;
    // Fade with distance
    const fade = Math.max(0, 1 - dist * 1.8);
    // Activity scales the whole thing
    return ripple * fade * (0.15 + clamped * 0.7);
  };
}

/**
 * Cortex Pulse — unified living visualization of cortex state.
 *
 * One organism, not separate zones. Combines:
 * - Base neural tissue (noise field that drifts)
 * - Heartbeat pulse that radiates from center
 * - Overall brightness = coherence
 * - Flow speed = activity level
 * - Occasional "sparks" at random positions (simulating memory writes/reads)
 */
export function cortexPulse(state: {
  coherence: number;
  activity: number;
  memoryCount: number;
}): ValueFunction {
  const { coherence, activity, memoryCount } = state;
  const coherenceClamped = Math.max(0, Math.min(1, coherence));
  const activityClamped = Math.max(0, Math.min(1, activity));

  // Pre-compute "spark" positions from memory count (deterministic hotspots)
  const sparkCount = Math.min(8, Math.max(2, Math.floor(memoryCount / 100)));
  const sparks = Array.from({ length: sparkCount }, (_, i) => {
    const hash = Math.sin(i * 127.1 + memoryCount * 0.1) * 43758.5453;
    const hash2 = Math.sin(i * 311.7 + memoryCount * 0.3) * 43758.5453;
    return {
      x: (hash - Math.floor(hash)),
      y: (hash2 - Math.floor(hash2)),
    };
  });

  // Simple value noise
  const hashFn = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    return hashFn(ix, iy) * (1 - sx) * (1 - sy)
      + hashFn(ix + 1, iy) * sx * (1 - sy)
      + hashFn(ix, iy + 1) * (1 - sx) * sy
      + hashFn(ix + 1, iy + 1) * sx * sy;
  };

  return (nx, ny, time) => {
    // ---- Layer 1: Neural tissue — drifting noise field ----
    // Speed of drift responds to activity level
    const driftSpeed = 0.05 + activityClamped * 0.15;
    const n1 = noise(nx * 3 + time * driftSpeed, ny * 3 + time * driftSpeed * 0.7);
    const n2 = noise(nx * 5.7 - time * driftSpeed * 0.5, ny * 5.7 + time * driftSpeed * 0.3);
    const tissue = (n1 * 0.6 + n2 * 0.4);

    // ---- Layer 2: Heartbeat — periodic radial pulse from center ----
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // Heartbeat rate: faster when active
    const heartRate = 0.8 + activityClamped * 0.6;
    const beatPhase = (time * heartRate) % 1;
    // Eased pulse — fast expand, slow fade (like a real heartbeat)
    const pulseRing = Math.abs(dist - beatPhase * 0.8);
    const heartbeat = Math.max(0, 1 - pulseRing * 12) * 0.5;

    // ---- Layer 3: Sparks — hotspots that glow near memory activity ----
    let sparkVal = 0;
    for (const spark of sparks) {
      const sdx = nx - spark.x;
      const sdy = ny - spark.y;
      const sDist = Math.sqrt(sdx * sdx + sdy * sdy);
      // Each spark pulses at its own phase
      const sparkPhase = Math.sin(time * 1.2 + spark.x * 20 + spark.y * 30) * 0.5 + 0.5;
      const glow = Math.max(0, 1 - sDist * 8) * sparkPhase * 0.4;
      sparkVal = Math.max(sparkVal, glow);
    }

    // ---- Combine: coherence controls overall brightness ----
    const baseBrightness = 0.08 + coherenceClamped * 0.35;
    const raw = tissue * baseBrightness + heartbeat + sparkVal;

    return Math.max(0, Math.min(1, raw));
  };
}

/**
 * Combine multiple value functions — takes the max value at each point.
 */
export function compose(...fns: ValueFunction[]): ValueFunction {
  return (nx, ny, time) => {
    let max = 0;
    for (const fn of fns) {
      const v = fn(nx, ny, time);
      if (v > max) max = v;
    }
    return max;
  };
}

/**
 * Mask a value function to a rectangular region.
 * Coordinates are normalized [0, 1].
 */
export function region(
  fn: ValueFunction,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): ValueFunction {
  return (nx, ny, time) => {
    if (nx < x1 || nx > x2 || ny < y1 || ny > y2) return 0;
    // Remap to local coordinates within the region
    const localX = (nx - x1) / (x2 - x1);
    const localY = (ny - y1) / (y2 - y1);
    return fn(localX, localY, time);
  };
}
