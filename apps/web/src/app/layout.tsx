import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";

// Inter for reading, labels and figures (its optical-size axis keeps small text open).
// Bricolage Grotesque for headlines: a grotesque with optical sizes and width, so big
// titles get a tighter, richer cut with more character than a system-style face.
const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  axes: ["opsz"],
});

const display = Bricolage_Grotesque({
  variable: "--font-heading",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

export const metadata: Metadata = {
  title: "The Anti-Roadmap: decide what not to build",
  description: "Your AI team for focused weeks. Check every new idea: DO it, DEFER it or DROP it. You decide.",
};

export const viewport: Viewport = {
  themeColor: "#fbfbfd",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${display.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">{children}</body>
    </html>
  );
}
