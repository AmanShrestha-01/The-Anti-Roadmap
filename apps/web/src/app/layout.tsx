import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Onest, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";

// Onest for reading, Bricolage Grotesque for headings (its optical-size axis tightens
// large headlines), Spline Sans Mono for small labels and figures.
const body = Onest({
  variable: "--font-body",
  subsets: ["latin"],
});

const heading = Bricolage_Grotesque({
  variable: "--font-heading",
  subsets: ["latin"],
  axes: ["opsz"],
});

const code = Spline_Sans_Mono({
  variable: "--font-code",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Anti-Roadmap: decide what not to build",
  description:
    "In development: a skeptical AI cofounder for early-stage founders. Planned weekly and on-demand commitment reviews will end in DO, DEFER or DROP, with your approval.",
};

export const viewport: Viewport = {
  themeColor: "#f7f4ee",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${body.variable} ${heading.variable} ${code.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">{children}</body>
    </html>
  );
}
