// ============================================================================
// CortexViz — WebGL particle system showing cortex as a living organism
//
// Each particle = a memory node. Behavior driven by live data:
//   - coherence → particle clustering (high = tight orbits, low = scattered)
//   - activity  → movement speed and pulse rate
//   - memories  → particle count
//   - sparks    → bright flashes at random positions (simulating writes/reads)
// ============================================================================

import { useRef, useMemo, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";

// ---- Types ----

export interface CortexVizProps {
  /** Coherence score 0-1 — controls clustering and brightness */
  coherence: number;
  /** Activity level 0-1 — controls speed and pulse rate */
  activity: number;
  /** Total memory count — drives particle count */
  memoryCount: number;
  /** CSS height for the container */
  height?: number;
  /** CSS class */
  className?: string;
}

// ---- Constants ----

const PARTICLE_COUNT = 200;
const WARM_GOLD = new THREE.Color("oklch(0.78 0.12 75)");
const DIM_GOLD = new THREE.Color("oklch(0.35 0.05 75)");
const ACCENT = new THREE.Color("oklch(0.72 0.19 155)");

// ---- Particle system ----

function Particles({
  coherence,
  activity,
  memoryCount,
}: {
  coherence: number;
  activity: number;
  memoryCount: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorArray = useMemo(() => new Float32Array(PARTICLE_COUNT * 3), []);

  // Pre-compute initial positions and velocities
  const particles = useMemo(() => {
    const data = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Distribute in a rough ellipsoid
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 1.5 + Math.random() * 1.5;
      data.push({
        // Position
        x: r * Math.sin(phi) * Math.cos(theta),
        y: (r * Math.cos(phi)) * 0.4, // flatten vertically
        z: r * Math.sin(phi) * Math.sin(theta) * 0.3, // shallow depth
        // Orbital properties
        orbitRadius: r,
        orbitSpeed: 0.1 + Math.random() * 0.3,
        orbitOffset: Math.random() * Math.PI * 2,
        // Visual
        baseScale: 0.015 + Math.random() * 0.025,
        sparkPhase: Math.random() * Math.PI * 2,
        isSpark: i < Math.min(12, Math.floor(memoryCount / 80)), // first N are "hot" sparks
      });
    }
    return data;
  }, [memoryCount]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const t = clock.getElapsedTime();
    const speed = 0.3 + activity * 0.8; // activity drives speed
    const clustering = 0.5 + coherence * 0.5; // coherence drives how tight orbits are
    const baseBrightness = 0.15 + coherence * 0.6;

    // Heartbeat pulse — stronger when active
    const heartbeat = Math.sin(t * (1.5 + activity * 2)) * 0.5 + 0.5;
    const heartbeatStrength = 0.1 + activity * 0.25;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];

      // Orbital motion — each particle orbits the center
      const angle = p.orbitOffset + t * p.orbitSpeed * speed;
      const r = p.orbitRadius * clustering;

      dummy.position.set(
        r * Math.cos(angle) + Math.sin(t * 0.2 + i) * 0.1,
        p.y + Math.sin(t * 0.5 + p.sparkPhase) * 0.15,
        p.z * 0.5
      );

      // Scale: base + heartbeat pulse + spark flash
      let scale = p.baseScale * (1 + heartbeat * heartbeatStrength);

      // Sparks: bright flash at random intervals
      if (p.isSpark) {
        const sparkCycle = Math.sin(t * 2.5 + p.sparkPhase) * 0.5 + 0.5;
        const sparkFlash = sparkCycle > 0.85 ? (sparkCycle - 0.85) / 0.15 : 0;
        scale *= 1 + sparkFlash * 3;
      }

      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Color: warm gold base, sparks flash accent green
      const color = p.isSpark
        ? DIM_GOLD.clone().lerp(
            ACCENT,
            Math.sin(t * 2.5 + p.sparkPhase) > 0.7 ? 0.8 : 0
          )
        : DIM_GOLD.clone().lerp(WARM_GOLD, baseBrightness);

      color.toArray(colorArray, i * 3);
    }

    mesh.instanceMatrix.needsUpdate = true;
    mesh.geometry.setAttribute(
      "color",
      new THREE.InstancedBufferAttribute(colorArray, 3)
    );
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]}>
      <circleGeometry args={[1, 8]} />
      <meshBasicMaterial vertexColors transparent opacity={0.9} />
    </instancedMesh>
  );
}

// ---- Center glow — the "core" ----

function CoreGlow({ coherence, activity }: { coherence: number; activity: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const pulse = Math.sin(t * (1.5 + activity * 2)) * 0.5 + 0.5;
    const scale = 0.15 + coherence * 0.2 + pulse * 0.05 * activity;
    mesh.scale.setScalar(scale);
  });

  return (
    <Float speed={1.5} rotationIntensity={0} floatIntensity={0.3}>
      <mesh ref={meshRef}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial
          color={ACCENT}
          transparent
          opacity={0.15 + coherence * 0.2}
        />
      </mesh>
    </Float>
  );
}

// ---- Main component ----

export function CortexViz({
  coherence,
  activity,
  memoryCount,
  height = 88,
  className,
}: CortexVizProps) {
  // Prevent R3F from capturing pointer events on the overlay
  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    gl.domElement.style.pointerEvents = "none";
  }, []);

  return (
    <div
      className={className}
      style={{ height, position: "relative", overflow: "hidden" }}
    >
      <Canvas
        camera={{ position: [0, 0, 3], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
        onCreated={handleCreated}
        style={{ background: "transparent" }}
      >
        <Particles
          coherence={coherence}
          activity={activity}
          memoryCount={memoryCount}
        />
        <CoreGlow coherence={coherence} activity={activity} />
      </Canvas>
    </div>
  );
}
