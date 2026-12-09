import type { Metadata, Viewport } from "next";

import { HowItWorksPage } from "@/components/home/home";

export const metadata: Metadata = { title: "How it works · The Anti-Roadmap" };
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function Page() {
  return <HowItWorksPage />;
}
