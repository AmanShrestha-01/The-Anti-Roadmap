import type { Metadata, Viewport } from "next";

import { DemoProvider } from "@/components/demo/demo-state";
import { DemoFrame } from "@/components/demo/frame";

export const metadata: Metadata = {
  title: { template: "%s · Anti-Roadmap prototype", default: "Anti-Roadmap prototype" },
  description: "Interactive prototype with scripted sample AI output. No AI model is called and nothing is saved.",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#fbfbfd", colorScheme: "light" };

/** The provider lives in the layout so the session survives moving between screens. */
export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <DemoProvider>
      <DemoFrame>{children}</DemoFrame>
    </DemoProvider>
  );
}
