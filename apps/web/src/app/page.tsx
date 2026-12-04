import type { Viewport } from "next";

import { Home } from "@/components/home/home";
import { modelWithProvider } from "@/lib/review/present";
import { getAiStatus } from "@/lib/strategic-context/api-client";

export const viewport: Viewport = { themeColor: "#fbfbfd", colorScheme: "light" };

/** Rendered per request: the model's name comes from the API, never from this file. */
export default async function HomePage() {
  const ai = await getAiStatus();
  const model = ai.ok && ai.data.model ? modelWithProvider(ai.data.model, ai.data.provider) : null;
  return <Home model={model} />;
}
