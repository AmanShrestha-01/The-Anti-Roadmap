import type { Metadata } from "next";

import { Outcome } from "@/components/demo/outcome";

export const metadata: Metadata = { title: "Decision outcome" };

export default function OutcomePage() {
  return <Outcome />;
}
