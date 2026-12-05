import type { Metadata, Viewport } from "next";

import { LiveFrame } from "@/components/review/live-frame";
import { modelWithProvider } from "@/lib/review/present";
import { getAiStatus } from "@/lib/strategic-context/api-client";

export const metadata: Metadata = {
  title: { template: "%s · The Anti-Roadmap", default: "AI review · The Anti-Roadmap" },
  // The context id in the URL is the only key to it until accounts exist.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#fbfbfd", colorScheme: "light" };

export default async function ReviewLayout({ children }: LayoutProps<"/review">) {
  const ai = await getAiStatus();
  const model = ai.ok && ai.data.model ? modelWithProvider(ai.data.model, ai.data.provider) : undefined;
  return <LiveFrame model={model}>{children}</LiveFrame>;
}
