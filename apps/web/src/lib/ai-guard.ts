import "server-only";

import { headers } from "next/headers";

import { AI_RUNS_PER_WINDOW, AI_WINDOW_MS, SlidingWindow, tooManyMessage, visitorKey } from "./rate-limit";

const aiRuns = new SlidingWindow(AI_RUNS_PER_WINDOW, AI_WINDOW_MS);

/** Null when this visitor may start an AI run now; otherwise the message to show. */
export async function aiRunRefusal(): Promise<string | null> {
  const h = await headers();
  const key = visitorKey(h.get("x-forwarded-for"), h.get("x-real-ip"));
  if (key === null) return null;
  const taken = aiRuns.take(key, Date.now());
  return taken.ok ? null : tooManyMessage(taken.retryAfterMs);
}
