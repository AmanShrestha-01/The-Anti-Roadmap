import type { Metadata } from "next";

import { IntakeCards } from "@/components/intake/intake-cards";

export const metadata: Metadata = {
  title: "Set up your company · The Anti-Roadmap",
  description: "Describe your company, goal and weekly capacity, one question at a time, then confirm the draft.",
};

export default function IntakePage() {
  return <IntakeCards />;
}
