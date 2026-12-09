"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The hero's week, in real 3D: a glass box as tall as a 15-hour week. Five example tasks
 * drop in and stack; the last two rise past the rim and glow red; then the sort lifts
 * one aside (later) and lets one float away (drop), and the rim turns green: it fits.
 * Then it starts again.
 *
 * Decorative and fixed: the tasks and hours are hand-written example copy (the same as
 * the page's "Try it" box), never a model's answer, and the canvas is hidden from
 * assistive technology; the hero's text says the same thing in words. Lights come from
 * three's own RoomEnvironment, so nothing is fetched from another site.
 */

export type ScenePhase = "filling" | "over" | "sorted";

type Block = { id: string; hours: number; color: string; pile: "keep" | "later" | "drop" };

// Bottom to top, in the order they drop. 24 h of work for a 15 h week.
const BLOCKS: readonly Block[] = [
  { id: "calls", hours: 4, color: "#1ccf6a", pile: "keep" },
  { id: "signup", hours: 3, color: "#f9d66b", pile: "keep" },
  { id: "onboarding", hours: 5, color: "#6ee7d2", pile: "keep" },
  { id: "backend", hours: 8, color: "#5d6380", pile: "later" },
  { id: "logo", hours: 4, color: "#8cc8f5", pile: "drop" },
];

const CAPACITY = 15;
const UNIT = 0.2; // scene units per hour
const SIDE = 1.9; // inner width and depth of the box
const SLAB = 1.66;
const GAP = 0.035;
const RIM = CAPACITY * UNIT;

// The loop, in seconds.
const DROP_EVERY = 0.75;
const DROP_TIME = 0.9;
const SORT_AT = 6.2;
const SORT_TIME = 1.4;
const RESET_AT = 11.2;
const LOOP = 12.4;

// Where set-aside work waits: beside the box and a little behind it.
const LATER_X = 2.35;
const LATER_Z = -1.1;
// Set-aside work shrinks a little: it is not this week's.
const LATER_SCALE = 0.72;

const GREEN = new THREE.Color("#1ccf6a");
const RED = new THREE.Color("#ff4d3d");
const IDLE = new THREE.Color("#2fd6c1");

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutBack = (x: number) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/** Where each slab rests in the stack (its centre), from the floor of the box. */
const REST: readonly number[] = (() => {
  let base = 0;
  return BLOCKS.map((b) => {
    const h = b.hours * UNIT;
    const y = base + h / 2;
    base += h;
    return y;
  });
})();

// The first slab to rise past the rim lands here; the sort reads as done here.
const OVER_AT = 3 * DROP_EVERY + DROP_TIME * 0.6;
const SORTED_AT = SORT_AT + SORT_TIME * 0.6;

/** What the box shows at time `t` of the loop. */
export function phaseAt(t: number): ScenePhase {
  if (t < OVER_AT || t >= RESET_AT) return "filling";
  return t < SORTED_AT ? "over" : "sorted";
}

type SlabState = { x: number; y: number; z: number; opacity: number; scale: number; heat: number };

function slabAt(i: number, t: number, still: boolean): SlabState {
  const b = BLOCKS[i];
  const rest = REST[i];
  const top = rest + (b.hours * UNIT) / 2;
  const over = top > RIM + 1e-6;
  if (still) {
    // Reduced motion: the sorted week, held.
    if (b.pile === "later") return { x: LATER_X, y: (b.hours * UNIT * LATER_SCALE) / 2, z: LATER_Z, opacity: 0.85, scale: LATER_SCALE, heat: 0 };
    if (b.pile === "drop") return { x: 0, y: 0, z: 0, opacity: 0, scale: 0.6, heat: 0 };
    return { x: 0, y: rest, z: 0, opacity: 1, scale: 1, heat: 0 };
  }

  const start = i * DROP_EVERY;
  const land = clamp01((t - start) / DROP_TIME);
  let y = rest + (1 - easeOutBack(land)) * 4.2;
  let x = 0;
  let z = 0;
  let opacity = land > 0 ? Math.min(1, land * 3) : 0;
  let scale = 1;
  // Red while it pokes over the rim and the sort hasn't started.
  let heat = over && land >= 1 && t < SORT_AT + 0.2 ? 0.5 + 0.5 * Math.sin(t * 7) : 0;

  const sort = easeInOut(clamp01((t - SORT_AT) / SORT_TIME));
  if (sort > 0) {
    if (b.pile === "later") {
      // Lifted out and set down beside the box.
      const arc = Math.sin(sort * Math.PI) * 1.1;
      x = LATER_X * sort;
      z = LATER_Z * sort;
      y = rest + ((b.hours * UNIT * LATER_SCALE) / 2 - rest) * sort + arc;
      opacity = 1 - 0.15 * sort;
      scale = 1 - (1 - LATER_SCALE) * sort;
      heat *= 1 - sort;
    } else if (b.pile === "drop") {
      y = rest + 2.6 * sort;
      x = -0.6 * sort;
      opacity = 1 - sort;
      scale = 1 - 0.35 * sort;
      heat *= 1 - sort;
    }
  }

  const reset = clamp01((t - RESET_AT) / (LOOP - RESET_AT));
  if (reset > 0) {
    opacity *= 1 - reset;
    scale *= 1 - 0.2 * reset;
  }
  return { x, y, z, opacity, scale, heat };
}

function Slab({ index, still }: { index: number; still: boolean }) {
  const block = BLOCKS[index];
  const mesh = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.MeshPhysicalMaterial>(null);
  const geometry = useMemo(
    () => new RoundedBoxGeometry(SLAB, Math.max(0.05, block.hours * UNIT - GAP), SLAB, 4, 0.07),
    [block.hours],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    const m = mesh.current;
    const mat = material.current;
    if (!m || !mat) return;
    const t = still ? 0 : state.clock.elapsedTime % LOOP;
    const s = slabAt(index, t, still);
    m.position.set(s.x, s.y, s.z);
    m.scale.setScalar(s.scale);
    mat.opacity = s.opacity;
    mat.emissiveIntensity = s.heat * 0.9;
    m.visible = s.opacity > 0.01;
  });

  return (
    <mesh ref={mesh} geometry={geometry} castShadow receiveShadow>
      <meshPhysicalMaterial
        ref={material}
        color={block.color}
        roughness={0.32}
        metalness={0.05}
        clearcoat={1}
        clearcoatRoughness={0.18}
        transparent
        emissive={RED}
        emissiveIntensity={0}
      />
    </mesh>
  );
}

/** The glass box: faint walls and glowing edges whose colour tells the state. */
// Shared by every edge and wall, and changed each frame, so they live outside React.
// This module only ever loads in the browser (next/dynamic, ssr: false).
// Unlit and outside tone mapping, so the rim reads as light, at its true colour.
const edge = new THREE.MeshBasicMaterial({ color: IDLE.clone(), toneMapped: false });
const walls = new THREE.MeshPhysicalMaterial({
  color: "#bff7e6",
  roughness: 0.08,
  metalness: 0,
  transmission: 0.92,
  thickness: 0.4,
  ior: 1.35,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide,
  depthWrite: false,
});

function GlassBox({ still }: { still: boolean }) {
  useFrame((state, delta) => {
    const t = still ? RESET_AT - 1 : state.clock.elapsedTime % LOOP;
    const phase = phaseAt(t);
    const target = phase === "over" ? RED : phase === "sorted" ? GREEN : IDLE;
    // Time-based, so a slow device changes colour as fast as a quick one.
    edge.color.lerp(target, still ? 1 : 1 - Math.exp(-delta * 9));
  });

  const half = SIDE / 2;
  const bar = 0.03;
  const edges: [number, number, number, number, number, number][] = [];
  for (const x of [-half, half]) for (const z of [-half, half]) edges.push([x, RIM / 2, z, bar, RIM, bar]);
  for (const y of [0, RIM]) {
    for (const z of [-half, half]) edges.push([0, y, z, SIDE + bar, bar, bar]);
    for (const x of [-half, half]) edges.push([x, y, 0, bar, bar, SIDE + bar]);
  }

  return (
    <group>
      {edges.map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} material={edge}>
          <boxGeometry args={[w, h, d]} />
        </mesh>
      ))}
      {/* Four walls and a floor; the top is open, like the week. */}
      <mesh position={[0, RIM / 2, -half]} material={walls}>
        <planeGeometry args={[SIDE, RIM]} />
      </mesh>
      <mesh position={[0, RIM / 2, half]} material={walls}>
        <planeGeometry args={[SIDE, RIM]} />
      </mesh>
      <mesh position={[-half, RIM / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={walls}>
        <planeGeometry args={[SIDE, RIM]} />
      </mesh>
      <mesh position={[half, RIM / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={walls}>
        <planeGeometry args={[SIDE, RIM]} />
      </mesh>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={walls}>
        <planeGeometry args={[SIDE, SIDE]} />
      </mesh>
    </group>
  );
}

/** A soft pool of light under the box, drawn from a radial gradient. */
function Glow() {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    if (g) {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "rgba(28,207,106,0.55)");
      r.addColorStop(0.5, "rgba(47,214,193,0.16)");
      r.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
      <planeGeometry args={[6, 6]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

function Floor() {
  return (
    <group>
      <Glow />
      <gridHelper args={[40, 80, "#1ccf6a", "#1d2a24"]} position={[0, -0.001, 0]} material-transparent material-opacity={0.35} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.45} />
      </mesh>
    </group>
  );
}

/** Reflections from a generated studio room: no network request. */
function lightStudio(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const pmrem = new THREE.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  camera.lookAt(0.9, 2, -0.3);
}

/** Leans the whole scene toward the pointer, and turns it slowly on its own. */
function Rig({ still, children }: { still: boolean; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const targetY = (still ? 0 : Math.sin(t * 0.25) * 0.35) + state.pointer.x * 0.45 - 0.55;
    const targetX = -state.pointer.y * 0.08;
    const k = 1 - Math.exp(-delta * 3);
    g.rotation.y += (targetY - g.rotation.y) * k;
    g.rotation.x += (targetX - g.rotation.x) * k;
    g.position.y = still ? 0 : Math.sin(t * 0.8) * 0.06;
  });
  return <group ref={group}>{children}</group>;
}

function PhaseWatch({ onPhase, still }: { onPhase?: (p: ScenePhase) => void; still: boolean }) {
  const last = useRef<ScenePhase | null>(null);
  useFrame((state) => {
    const p = still ? "sorted" : phaseAt(state.clock.elapsedTime % LOOP);
    if (p !== last.current) {
      last.current = p;
      onPhase?.(p);
    }
  });
  return null;
}

export function WeekScene({
  className,
  onPhase,
  still = false,
  distance = 1,
}: {
  className?: string;
  /** Camera distance, as a multiple of the default; above 1 frames more of the scene. */
  distance?: number;
  onPhase?: (phase: ScenePhase) => void;
  /** Reduced motion: draw the sorted week once and stop. */
  still?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  // Stop drawing while the hero is scrolled away.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={host} className={`${className ?? ""} transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        frameloop={still ? "demand" : visible ? "always" : "never"}
        camera={{ position: [7.6 * distance, 5.9 * distance + 0.6 * (distance - 1), 10.6 * distance], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl, scene, camera }) => {
          lightStudio(gl, scene, camera);
          requestAnimationFrame(() => setReady(true));
        }}
      >
        <fog attach="fog" args={["#07090b", 9 * distance, 22 * distance]} />
        <ambientLight intensity={0.25} />
        <directionalLight
          position={[4, 8, 5]}
          intensity={2.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <pointLight position={[-3, 1.5, 2]} intensity={6} color="#1ccf6a" distance={9} />
        <pointLight position={[3, 4, -3]} intensity={4} color="#6ee7d2" distance={10} />
        <Rig still={still}>
          <GlassBox still={still} />
          {BLOCKS.map((b, i) => (
            <Slab key={b.id} index={i} still={still} />
          ))}
          <Floor />
        </Rig>
        <PhaseWatch onPhase={onPhase} still={still} />
      </Canvas>
    </div>
  );
}

export default WeekScene;
