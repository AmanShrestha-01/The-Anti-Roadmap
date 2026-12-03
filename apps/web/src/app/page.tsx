import { BuildStatusSection } from "@/components/landing/build-status";
import { Hero } from "@/components/landing/hero";
import { Principles } from "@/components/landing/principles";
import { Problem } from "@/components/landing/problem";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { Verdicts } from "@/components/landing/verdicts";
import { Workflows } from "@/components/landing/workflows";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        <span id="top" />
        <Hero />
        <Problem />
        <Workflows />
        <Verdicts />
        <Principles />
        <BuildStatusSection />
      </main>
      <SiteFooter />
    </>
  );
}
