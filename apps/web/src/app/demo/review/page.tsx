import type { Metadata } from "next";

import { Review } from "@/components/demo/review";

export const metadata: Metadata = { title: "Decision review" };

export default function ReviewPage() {
  return <Review />;
}
