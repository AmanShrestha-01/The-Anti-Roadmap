import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter for everything, with its optical-size axis: small text gets the open text cut and
// big headings the tighter display cut, the way system UI fonts behave. Labels and figures
// use the same face with tabular numbers, so the site reads as one voice.
const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  axes: ["opsz"],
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
      className={`${inter.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">{children}</body>
    </html>
  );
}
