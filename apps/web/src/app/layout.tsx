import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

// Geist for reading and headings (clean and tight at large sizes), Geist Mono for small
// labels and figures, Instrument Serif only for the home page's quote.
const body = Geist({
  variable: "--font-body",
  subsets: ["latin"],
});

const heading = Geist({
  variable: "--font-heading",
  subsets: ["latin"],
});

const code = Geist_Mono({
  variable: "--font-code",
  subsets: ["latin"],
});

const quote = Instrument_Serif({
  variable: "--font-quote",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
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
      className={`${body.variable} ${heading.variable} ${code.variable} ${quote.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">{children}</body>
    </html>
  );
}
