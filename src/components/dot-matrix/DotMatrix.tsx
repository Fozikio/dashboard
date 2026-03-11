// ============================================================================
// DotMatrix — Canvas-based halftone/stipple renderer
//
// Accepts a value function (x, y) → [0, 1] and renders a grid of dots where
// dot radius maps to value intensity. The grid spacing is fixed; only radius
// varies — classic halftone printing technique.
//
// Performance: batched path draws, IntersectionObserver visibility gating,
// time-based animation decoupled from frame rate, ResizeObserver for sizing.
// ============================================================================

import { useRef, useEffect, useCallback } from "react";

// ---- Types ----

/** Maps normalized grid coordinates to a value [0, 1]. */
export type ValueFunction = (
  /** Normalized x position [0, 1] across the canvas */
  nx: number,
  /** Normalized y position [0, 1] across the canvas */
  ny: number,
  /** Current animation time in seconds */
  time: number
) => number;

export type DotAnimation = "none" | "pulse" | "reveal" | "wave" | "drift" | "breathe";

export interface DotMatrixProps {
  /** Value function mapping (nx, ny, time) → [0, 1] dot intensity */
  value: ValueFunction;
  /** Grid spacing in pixels between dot centers (default: 8) */
  spacing?: number;
  /** Maximum dot radius in pixels (default: 4) */
  maxRadius?: number;
  /** Minimum dot radius — dots below this are hidden (default: 0.3) */
  minRadius?: number;
  /** Dot color — CSS color string (default: warm white) */
  color?: string;
  /** Dot opacity (default: 0.85) */
  opacity?: number;
  /** Animation style (default: "none") */
  animation?: DotAnimation;
  /** Animation cycle duration in seconds (default: 3.0) */
  animationSpeed?: number;
  /** CSS class for the container */
  className?: string;
  /** Explicit width — if omitted, fills parent container */
  width?: number;
  /** Explicit height — if omitted, fills parent container */
  height?: number;
}

// ---- Warm color palette ----

const WARM_COLORS = [
  "oklch(0.80 0.12 80)",   // warm gold
  "oklch(0.75 0.10 60)",   // amber
  "oklch(0.70 0.08 45)",   // warm orange-tan
];

/**
 * Parse a CSS color to an RGBA fill style the canvas can use.
 * For "warm" preset, cycles through the warm palette based on position.
 */
function resolveColor(color: string, nx: number, ny: number): string {
  if (color === "warm") {
    const idx = Math.floor((nx * 3 + ny * 7) * 1000) % WARM_COLORS.length;
    return WARM_COLORS[idx];
  }
  return color;
}

// ---- Animation modulators ----

// Simple 2D value noise for organic movement
function noise2d(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  // Smoothstep for eased interpolation (GSAP-like feel)
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  // Hash corners
  const h = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const n00 = h(ix, iy);
  const n10 = h(ix + 1, iy);
  const n01 = h(ix, iy + 1);
  const n11 = h(ix + 1, iy + 1);
  return n00 * (1 - sx) * (1 - sy) + n10 * sx * (1 - sy) + n01 * (1 - sx) * sy + n11 * sx * sy;
}

function getAnimationModulator(
  animation: DotAnimation,
  nx: number,
  ny: number,
  time: number,
  cycleDuration: number
): number {
  if (animation === "none") return 1;

  const phase = (time % cycleDuration) / cycleDuration;

  switch (animation) {
    case "pulse": {
      // Gentle sine pulse — all dots breathe together
      return 0.7 + 0.3 * Math.sin(phase * Math.PI * 2);
    }
    case "reveal": {
      // Dots appear in a sweep from left to right, then hold
      const threshold = phase;
      return nx < threshold ? 1 : 0;
    }
    case "wave": {
      // Radial wave emanating from center
      const dist = Math.sqrt((nx - 0.5) ** 2 + (ny - 0.5) ** 2);
      const wave = Math.sin((dist * 6 - phase * Math.PI * 2)) * 0.5 + 0.5;
      return 0.5 + 0.5 * wave;
    }
    case "drift": {
      // Noise-based organic drift — each dot modulated by smooth noise field
      // The noise field itself drifts over time, creating GSAP-like staggered motion
      const noiseVal = noise2d(nx * 3 + time * 0.15, ny * 3 + time * 0.1);
      const noiseVal2 = noise2d(nx * 5 - time * 0.08, ny * 5 + time * 0.12);
      return 0.4 + 0.6 * (noiseVal * 0.6 + noiseVal2 * 0.4);
    }
    case "breathe": {
      // Per-dot staggered breathing — each dot has its own phase offset
      // Creates a ripple-like effect where groups of dots pulse in waves
      const dotPhase = noise2d(nx * 4, ny * 4); // deterministic per-dot offset
      const eased = Math.sin((phase + dotPhase) * Math.PI * 2);
      // Cubic ease-out for smoother peaks (GSAP power2.out feel)
      const t = eased * 0.5 + 0.5;
      const easeOut = 1 - (1 - t) * (1 - t);
      return 0.5 + 0.5 * easeOut;
    }
    default:
      return 1;
  }
}

// ---- Component ----

export function DotMatrix({
  value,
  spacing = 8,
  maxRadius = 4,
  minRadius = 0.3,
  color = "warm",
  opacity = 0.85,
  animation = "none",
  animationSpeed = 3.0,
  className,
  width,
  height,
}: DotMatrixProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animFrameRef = useRef<number>(0);
  const isVisibleRef = useRef(true);
  const sizeRef = useRef({ w: 0, h: 0 });
  const dprRef = useRef(1);

  // Stable refs for values that change — avoids re-creating the render loop
  const propsRef = useRef({
    value,
    spacing,
    maxRadius,
    minRadius,
    color,
    opacity,
    animation,
    animationSpeed,
  });
  propsRef.current = {
    value,
    spacing,
    maxRadius,
    minRadius,
    color,
    opacity,
    animation,
    animationSpeed,
  };

  const draw = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const {
      value: valueFn,
      spacing: sp,
      maxRadius: maxR,
      minRadius: minR,
      color: dotColor,
      opacity: dotOpacity,
      animation: anim,
      animationSpeed: speed,
    } = propsRef.current;

    const { w, h } = sizeRef.current;
    const dpr = dprRef.current;

    // Clear
    ctx.clearRect(0, 0, w * dpr, h * dpr);

    if (w === 0 || h === 0) return;

    const cols = Math.floor(w / sp);
    const rows = Math.floor(h / sp);

    if (cols === 0 || rows === 0) return;

    // Offset to center the grid
    const offsetX = (w - cols * sp) / 2 + sp / 2;
    const offsetY = (h - rows * sp) / 2 + sp / 2;

    const timeSec = time / 1000;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.globalAlpha = dotOpacity;

    // When color is uniform, batch all dots in one path for performance
    const isUniformColor = dotColor !== "warm";

    if (isUniformColor) {
      ctx.fillStyle = dotColor;
      ctx.beginPath();
    }

    for (let row = 0; row < rows; row++) {
      const ny = rows > 1 ? row / (rows - 1) : 0.5;
      const cy = offsetY + row * sp;

      for (let col = 0; col < cols; col++) {
        const nx = cols > 1 ? col / (cols - 1) : 0.5;
        const cx = offsetX + col * sp;

        const rawValue = valueFn(nx, ny, timeSec);
        const modulator = getAnimationModulator(anim, nx, ny, timeSec, speed);
        const v = Math.max(0, Math.min(1, rawValue * modulator));

        const r = v * maxR;
        if (r < minR) continue;

        if (isUniformColor) {
          // Batch: add arc to current path
          ctx.moveTo(cx + r, cy);
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
        } else {
          // Per-dot color (warm palette)
          ctx.fillStyle = resolveColor(dotColor, nx, ny);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (isUniformColor) {
      ctx.fill();
    }

    ctx.restore();
  }, []);

  // Animation loop
  useEffect(() => {
    const hasAnimation = animation !== "none";
    let running = true;

    // Check reduced motion preference
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const prefersReducedMotion = motionQuery.matches;

    function loop(time: number) {
      if (!running) return;

      if (isVisibleRef.current) {
        draw(hasAnimation && !prefersReducedMotion ? time : 0);
      }

      if (hasAnimation && !prefersReducedMotion) {
        animFrameRef.current = requestAnimationFrame(loop);
      }
    }

    // Initial draw (always)
    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [animation, draw]);

  // Redraw on prop changes when not animating
  useEffect(() => {
    if (animation === "none") {
      draw(0);
    }
  }, [value, spacing, maxRadius, minRadius, color, opacity, animation, draw]);

  // Canvas sizing via ResizeObserver (or explicit dimensions)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    function updateSize() {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      dprRef.current = dpr;

      const w = width ?? container!.clientWidth;
      const h = height ?? container!.clientHeight;

      sizeRef.current = { w, h };
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      // Trigger redraw after resize
      if (animation === "none") {
        draw(0);
      }
    }

    updateSize();

    if (width !== undefined && height !== undefined) return;

    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, [width, height, animation, draw]);

  // Visibility gating via IntersectionObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0 }
    );

    io.observe(container);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: width ? `${width}px` : "100%",
        height: height ? `${height}px` : "100%",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          position: "absolute",
          inset: 0,
        }}
      />
    </div>
  );
}
