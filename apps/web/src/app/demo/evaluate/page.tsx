import type { Metadata } from "next";

import { Evaluate } from "@/components/demo/evaluate";

export const metadata: Metadata = { title: "Evaluate an initiative" };

export default function EvaluatePage() {
  return <Evaluate />;
}
