"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";

import { DotField } from "@/components/visual/dot-field";

import type { ScenePhase } from "./week-scene";

// three.js loads only in the browser, after the page is interactive, and only here.
const WeekScene = dynamic(() => import("./week-scene"), { ssr: false, loading: () => null });

// Software renderers draw the glass box on the CPU and freeze the page; the dot form is
// the better experience there.
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i;

let cachedSupport: boolean | undefined;

/** True only for hardware-accelerated WebGL. Checked once per page load. */
function webglSupported(): boolean {
  if (cachedSupport !== undefined) return cachedSupport;
  cachedSupport = false;
  try {
    const canvas = document.createElement("canvas");
    const options = { failIfMajorPerformanceCaveat: true };
    const gl = (canvas.getContext("webgl2", options) ?? canvas.getContext("webgl", options)) as WebGLRenderingContext | null;
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    cachedSupport = !SOFTWARE_RENDERER.test(renderer);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cachedSupport = false;
  }
  return cachedSupport;
}

const noop = () => () => {};

const NARROW = "(max-width: 640px)";
function watchNarrow(change: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", change);
  return () => mq.removeEventListener("change", change);
}
// On a phone the canvas is tall and thin: step the camera back so the box sits small
// above the headline instead of filling the screen.
const NARROW_DISTANCE = 1.45;

// Example copy only: the scene's five tasks are fixed, like the "Try it" box.
const CAPTION: Record<ScenePhase, { text: string; tone: string }> = {
  filling: { text: "Your week · 15 h", tone: "bg-white/10 text-white ring-white/15" },
  over: { text: "24 of 15 h · 9 h over", tone: "bg-[#ff4d3d] text-white ring-[#ff4d3d]/40" },
  sorted: { text: "12 of 15 h · it fits", tone: "bg-electric text-charcoal ring-electric/40" },
};

/**
 * The hero's 3D week box, with a caption that follows it. Falls back to the dot form
 * when WebGL is missing; holds the sorted week still under reduced motion.
 */
export function HeroVisual({
  className,
  caption: showCaption = true,
  distance,
}: {
  className?: string;
  distance?: number;
  /** The example's hours under the box. Off where the page shows the founder's own week. */
  caption?: boolean;
}) {
  const reduce = useReducedMotion() ?? false;
  // Server: false (render nothing heavy); client: the real answer.
  const webgl = useSyncExternalStore(noop, webglSupported, () => false);
  const narrow = useSyncExternalStore(watchNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [phase, setPhase] = useState<ScenePhase>("filling");

  if (!webgl) {
    return <DotField shape="box" center={[0.74, 0.5]} mobileCenter={[0.5, 0.27]} size={0.5} cell={5} className={className} />;
  }

  const caption = CAPTION[reduce ? "sorted" : phase];
  return (
    <div className={className} aria-hidden>
      {/* Keyed so the camera is placed again when the screen crosses the phone width. */}
      <WeekScene
        key={narrow ? "narrow" : "wide"}
        className="absolute inset-0"
        onPhase={setPhase}
        still={reduce}
        distance={(distance ?? 1) * (narrow ? NARROW_DISTANCE : 1)}
      />
      {showCaption ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-[16%] flex justify-center sm:bottom-[8%] lg:bottom-[14%]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={caption.text}
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.35 }}
              className={`rounded-full px-4 py-1.5 font-mono text-sm font-semibold ring-4 backdrop-blur ${caption.tone}`}
            >
              {caption.text}
            </motion.span>
          </AnimatePresence>
        </div>
      ) : null}
    </div>
  );
}
