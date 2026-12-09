import type { Metadata, Viewport } from "next";
import { Geist, Inter } from "next/font/google";
import { ViewTransition } from "react";

import { SiteScene } from "@/components/scene/site-scene";

import "./globals.css";

// Inter for reading, labels and figures (its optical-size axis keeps small text open).
// Geist for headlines: a quiet, geometric grotesque that suits the monochrome theme.
const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  axes: ["opsz"],
});

const display = Geist({
  variable: "--font-heading",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Anti-Roadmap: decide what not to build",
  description: "Your AI team for focused weeks. Check every new idea: DO it, DEFER it or DROP it. You decide.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${display.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">
        {/* One dot scene for the whole site, behind every page; it morphs between pages. */}
        <SiteScene />
        <ViewTransition update="page" default="none">
          <div className="relative z-10 flex min-h-full flex-1 flex-col">{children}</div>
        </ViewTransition>
      </body>
    </html>
  );
}
