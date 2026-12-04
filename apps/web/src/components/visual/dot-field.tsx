"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/**
 * A morphing 3D form drawn as a grid of glowing dots. Each dot ray-marches a signed
 * distance field; its colour comes from the surface direction (an iridescent green, teal
 * and mint), its size from the light. A blurred copy of the canvas gives the glow. The
 * form leans toward the cursor. Decorative only: hidden from assistive tech, it never
 * shows data, draws one still frame under reduced motion and pauses off screen.
 */

export type DotShape = "blob" | "torus" | "box" | "octa";

type Props = {
  shape?: DotShape;
  /** Distance between dots, in CSS pixels. */
  cell?: number;
  /** Where the form sits, as fractions of the width and height. */
  center?: readonly [number, number];
  /** Used instead of `center` below 768 px wide. */
  mobileCenter?: readonly [number, number];
  /** The form's diameter as a fraction of the shorter side. */
  size?: number;
  speed?: number;
  /** Strength of the glow layer, 0 to 1. */
  glow?: number;
  className?: string;
};

const BOUND = 1.4;
const LEVELS = 6;
// Iridescent ramp: deep green, green, teal, mint, a warm pink glint, near white.
const PALETTE = ["#0f9f5a", "#1ccf6a", "#2fd6c1", "#8ef5d0", "#f3a6c8", "#f2fffa"];

function sdf(shape: DotShape, x: number, y: number, z: number, t: number): number {
  switch (shape) {
    case "blob": {
      // An upright, bean-like form whose surface keeps folding.
      const fold =
        0.26 * Math.sin(2.1 * x + t) * Math.sin(2.6 * y + 1.3 * t) * Math.sin(1.9 * z + 0.7 * t) +
        0.09 * Math.sin(5 * x + 4 * y - 1.8 * t) * Math.cos(3 * z + t);
      return (Math.hypot(x * 1.08, y * 0.82 + 0.12 * Math.sin(t * 0.6 + x * 2), z * 1.05) - 0.98 + fold) * 0.6;
    }
    case "torus":
      return (Math.hypot(Math.hypot(x, z) - 0.78, y) - 0.33 + 0.05 * Math.sin(4 * x + t)) * 0.9;
    case "box": {
      const b = 0.66;
      const r = 0.14;
      const qx = Math.abs(x) - b + r;
      const qy = Math.abs(y) - b + r;
      const qz = Math.abs(z) - b + r;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    }
    case "octa":
      return (Math.abs(x) + Math.abs(y) + Math.abs(z) - 1.1) * 0.57735;
  }
}

export function DotField({
  shape = "blob",
  cell = 6,
  center = [0.5, 0.5],
  mobileCenter,
  size = 0.8,
  speed = 1,
  glow = 0.8,
  className = "",
}: Props) {
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const [cx0, cy0] = center;
  const [mx0, my0] = mobileCenter ?? center;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const glowCanvas = glowRef.current;
    const ctx = canvas?.getContext("2d");
    const gctx = glowCanvas?.getContext("2d");
    if (!wrap || !canvas || !glowCanvas || !ctx || !gctx) return;

    let w = 0;
    let h = 0;
    let visible = true;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      w = r.width;
      h = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The glow is blurred anyway, so it renders at a quarter of the size.
      glowCanvas.width = Math.max(1, Math.round(w / 4));
      glowCanvas.height = Math.max(1, Math.round(h / 4));
      glowCanvas.style.width = `${w}px`;
      glowCanvas.style.height = `${h}px`;
    };

    const frame = (now: number) => {
      // A hidden or not-yet-laid-out container has no size: nothing to draw, and
      // drawImage throws on a zero-sized canvas. ResizeObserver redraws once it has one.
      if (canvas.width === 0 || canvas.height === 0) return;
      const t = reduce ? 2 : ((now - start) / 1000) * speed;
      const mobile = w < 768;
      const cx = (mobile ? mx0 : cx0) * w;
      const cy = (mobile ? my0 : cy0) * h;
      const scale = (Math.min(w, h) * size) / 2 / 1.05;

      tilt.x += (pointer.y * 0.6 - tilt.x) * 0.06;
      tilt.y += (pointer.x * 0.9 - tilt.y) * 0.06;
      const a = t * 0.4 + tilt.y;
      const b = -0.25 + tilt.x;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const cb = Math.cos(b);
      const sb = Math.sin(b);
      const obj = (x: number, y: number, z: number): [number, number, number] => {
        const y1 = y * cb - z * sb;
        const z1 = y * sb + z * cb;
        return [x * ca + z1 * sa, y1, -x * sa + z1 * ca];
      };
      const field = (x: number, y: number, z: number) => {
        const [ox, oy, oz] = obj(x, y, z);
        return sdf(shape, ox, oy, oz, t);
      };

      const buckets: number[][][] = PALETTE.map(() => Array.from({ length: LEVELS }, () => []));
      const L = [-0.4, 0.6, -0.7];
      const span = BOUND * scale;
      const i0 = Math.max(0, Math.floor((cx - span) / cell));
      const i1 = Math.min(Math.ceil(w / cell), Math.ceil((cx + span) / cell));
      const j0 = Math.max(0, Math.floor((cy - span) / cell));
      const j1 = Math.min(Math.ceil(h / cell), Math.ceil((cy + span) / cell));

      for (let j = j0; j < j1; j++) {
        for (let i = i0; i < i1; i++) {
          const px = (i + 0.5) * cell;
          const py = (j + 0.5) * cell;
          const u = (px - cx) / scale;
          const v = -(py - cy) / scale;
          const rr = u * u + v * v;
          if (rr > BOUND * BOUND) continue;
          let z = -Math.sqrt(BOUND * BOUND - rr);
          const zEnd = -z;
          let hit = false;
          for (let s = 0; s < 44 && z < zEnd; s++) {
            const d = field(u, v, z);
            if (d < 0.004) {
              hit = true;
              break;
            }
            z += d;
          }
          if (!hit) continue;
          const e = 0.012;
          let nx = field(u + e, v, z) - field(u - e, v, z);
          let ny = field(u, v + e, z) - field(u, v - e, z);
          let nz = field(u, v, z + e) - field(u, v, z - e);
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl;
          ny /= nl;
          nz /= nl;
          const diffuse = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
          const rim = (1 - Math.abs(nz)) ** 2;
          // Dim inside, bright toward the edges: a lit glass form rather than a solid.
          const spec = diffuse ** 32;
          const lit = Math.min(1, 0.06 + 0.75 * diffuse ** 1.6 + 0.85 * rim ** 1.3 + 0.6 * spec);
          // Colour follows the surface direction and drifts over it, so it shimmers as it turns.
          const [ox, oy] = obj(u, v, z);
          const hue = 0.45 + 0.3 * nx + 0.2 * ny + 0.16 * Math.sin(oy * 4 + ox * 3 + t * 0.9) + 0.08 * Math.sin(ox * 9 - t * 1.3);
          let c = Math.max(0, Math.min(PALETTE.length - 2, Math.floor(hue * (PALETTE.length - 1))));
          if (spec > 0.75 || (rim > 0.55 && lit > 0.85)) c = PALETTE.length - 1;
          const level = Math.min(LEVELS - 1, Math.floor(lit * LEVELS));
          buckets[c][level].push(px, py);
        }
      }

      ctx.clearRect(0, 0, w, h);
      buckets.forEach((levels, c) => {
        ctx.fillStyle = PALETTE[c];
        levels.forEach((pts, level) => {
          if (!pts.length) return;
          const k = (level + 1) / LEVELS;
          const radius = cell * (0.1 + 0.3 * k);
          ctx.globalAlpha = 0.1 + 0.9 * k;
          ctx.beginPath();
          for (let q = 0; q < pts.length; q += 2) {
            ctx.moveTo(pts[q] + radius, pts[q + 1]);
            ctx.arc(pts[q], pts[q + 1], radius, 0, Math.PI * 2);
          }
          ctx.fill();
        });
      });
      ctx.globalAlpha = 1;

      gctx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
      gctx.drawImage(canvas, 0, 0, glowCanvas.width, glowCanvas.height);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 33) return;
      last = now;
      frame(now);
    };

    const onMove = (e: PointerEvent) => {
      pointer.x = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      pointer.y = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      frame(performance.now());
    });
    ro.observe(wrap);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(wrap);
    if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });
    frame(performance.now());
    if (!reduce) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [shape, cell, cx0, cy0, mx0, my0, size, speed, reduce]);

  return (
    <div ref={wrapRef} aria-hidden className={`pointer-events-none overflow-hidden ${className}`}>
      <canvas ref={glowRef} className="absolute inset-0 blur-2xl" style={{ opacity: glow }} />
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
