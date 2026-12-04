"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { SiteBar } from "@/components/brand/site-bar";
import { Mark } from "@/components/brand/mark";
import { FLAT_TONE, WeekCube, type CubeBlock, type CubePlace } from "@/components/cube/week-cube";
import { Backdrop, MaskLine, Story, Ticker } from "@/components/demo/landing";
import { btnPrimary, btnSecondary, EASE, Eyebrow, Icon, Reveal } from "@/components/demo/ui";
import { comingNext, howItWorks, mondayExample, PILE_LABEL, workingToday, type MondayPile } from "@/content/home";

/**
 * The home page: the bright cube design, written for first-time founders. The only live
 * value on it is the model's name, passed in from the API's /ai/status. Everything else is
 * fixed copy, and each feature is marked as working today or coming next.
 */

type Phase = "empty" | "pile" | "sorted";

const PLACE: Record<MondayPile, CubePlace> = { "this-week": "in", later: "aside", drop: "gone" };

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#problem", label: "An example" },
  { href: "#today", label: "What works today" },
] as const;

function MondayCube() {
  const [phase, setPhase] = useState<Phase>("empty");
  const blocks: CubeBlock[] =
    phase === "empty"
      ? []
      : mondayExample.tasks.map((t) => ({ id: t.id, label: t.label, hours: t.hours, tone: t.tone, place: phase === "pile" ? "in" : PLACE[t.pile] }));
  const status = { text: mondayExample.status[phase], tone: phase === "pile" ? "over" : phase === "sorted" ? "fit" : "neutral" } as const;

  return (
    <div>
      <div className="relative mx-auto h-[470px] w-full max-w-[560px] sm:h-[540px] lg:h-[600px]">
        <WeekCube capacity={mondayExample.capacityHours} blocks={blocks} status={status} className="h-full w-full" sceneClassName="translate-y-6 scale-[0.52] sm:translate-y-0 sm:scale-[0.8] lg:scale-95" />
        <span className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-sun px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-charcoal">
          Example · sample week
        </span>
      </div>

      <div className="mt-2 flex flex-col items-center gap-3 text-center">
        <div className="flex flex-wrap justify-center gap-2">
          {phase === "empty" ? (
            <button type="button" onClick={() => setPhase("pile")} className={btnPrimary}>
              <Icon name="plus" className="size-4" />
              Pour in a Monday
            </button>
          ) : null}
          {phase === "pile" ? (
            <button type="button" onClick={() => setPhase("sorted")} className={btnPrimary}>
              <Icon name="spark" className="size-4" />
              Sort it into a week that fits
            </button>
          ) : null}
          {phase !== "empty" ? (
            <button type="button" onClick={() => setPhase("empty")} className={btnSecondary}>
              <Icon name="reset" className="size-4" />
              Start again
            </button>
          ) : null}
        </div>
        <p aria-live="polite" className="max-w-md text-sm text-quiet">
          {mondayExample.text[phase]}
        </p>
      </div>

      <AnimatePresence initial={false}>
        {phase === "sorted" ? (
          <motion.ul
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mx-auto mt-5 grid max-w-xl gap-2"
          >
            {mondayExample.tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-3 rounded-2xl border border-rule bg-white/85 px-3.5 py-2.5 text-left backdrop-blur">
                <span className={`mt-1 size-3 shrink-0 rounded ${FLAT_TONE[t.tone]}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-charcoal">
                    {t.label} <span className="font-mono text-xs font-normal text-quiet">· {t.hours} h</span>
                  </span>
                  <span className="block text-xs text-slate">{t.why}</span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    t.pile === "this-week" ? "bg-go-soft text-go" : t.pile === "later" ? "bg-sun-soft text-defer" : "bg-cut-soft text-cut"
                  }`}
                >
                  {PILE_LABEL[t.pile]}
                </span>
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Hero({ model }: { model: string | null }) {
  return (
    <section className="relative overflow-hidden px-5 pb-16 pt-14 sm:pt-20">
      <Backdrop />
      <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-12 lg:gap-6">
        <div className="relative z-10 lg:col-span-6">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate ring-1 ring-charcoal/[0.07] backdrop-blur"
          >
            <span className="size-1.5 rounded-full bg-go" aria-hidden />
            For founders with more to do than hours to do it
          </motion.p>

          <h1 className="mt-6 text-[clamp(2.6rem,6.4vw,5.6rem)] font-semibold leading-[0.94] tracking-[-0.045em]">
            <MaskLine delay={0.15}>Every great company</MaskLine>{" "}
            <MaskLine delay={0.27}>said no to</MaskLine>{" "}
            <MaskLine delay={0.39}>almost everything.</MaskLine>
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.55 }}
            className="mt-5 text-[clamp(1.5rem,2.6vw,2.2rem)] font-display font-semibold leading-tight tracking-[-0.02em] text-electric"
          >
            Build yours, one focused week at a time.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.7 }}>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate">
              Pour in everything on your plate. See what actually fits in your week. Before you say yes to something new, get a straight answer:{" "}
              <strong className="font-semibold text-charcoal">do it now, wait, or drop it</strong>. You always make the call.
            </p>
            <p className="mt-4 flex max-w-lg items-start gap-2.5 text-sm text-slate">
              <Icon name="spark" className="mt-0.5 size-4 shrink-0 text-electric" />
              {model ? (
                <span>
                  Reviews are written live by <strong className="font-semibold text-charcoal">{model}</strong>, an OpenAI model, playing four reviewers:
                  an analyst, a strategist, a skeptic and a fact checker.
                </span>
              ) : (
                <span>The AI review is switched off on this server right now. You can still set up and fill your week.</span>
              )}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/intake" className={btnPrimary}>
                Get started, it takes 2 minutes
                <Icon name="arrow" className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <a href="#how" className={btnSecondary}>
                See how it works
              </a>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="relative lg:col-span-6"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.3 }}
        >
          <MondayCube />
        </motion.div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 px-5 py-24 sm:py-28">
      <div className="mx-auto max-w-[1320px]">
        <Reveal className="max-w-3xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-4 text-[clamp(2.2rem,5vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.045em]">
            Set up once. <span className="text-quiet">Then protect every week.</span>
          </h2>
        </Reveal>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {howItWorks.map((item, i) => (
            <Reveal key={item.step} delay={i * 0.08}>
              <li className="flex h-full flex-col rounded-[28px] border border-rule bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-quiet">{item.step}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${item.status === "built" ? "bg-go-soft text-go" : "bg-sun-soft text-defer"}`}
                  >
                    {item.status === "built" ? "Works today" : "Coming next"}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-semibold leading-snug tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">{item.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Today() {
  return (
    <section id="today" className="scroll-mt-24 px-5 py-24 sm:py-28">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-5 lg:grid-cols-2">
        <Reveal className="rounded-[32px] bg-charcoal p-8 text-white sm:p-12">
          <Eyebrow className="text-white/60">Works today</Eyebrow>
          <ul className="mt-8 space-y-6">
            {workingToday.map(([title, body]) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-electric">
                  <Icon name="check" className="size-4" />
                </span>
                <span>
                  <span className="block text-lg font-semibold">{title}</span>
                  <span className="text-white/70">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal className="rounded-[32px] bg-sun p-8 sm:p-12" delay={0.1}>
          <Eyebrow className="text-charcoal/70">Coming next</Eyebrow>
          <ul className="mt-8 space-y-6">
            {comingNext.map(([title, body]) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-charcoal text-sun">
                  <Icon name="compass" className="size-4" />
                </span>
                <span>
                  <span className="block text-lg font-semibold">{title}</span>
                  <span className="text-charcoal/75">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="relative overflow-hidden px-5 pb-28">
      <Reveal className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[40px] bg-electric px-6 py-20 text-center text-white sm:px-12 sm:py-28">
        <div aria-hidden className="absolute -right-24 -top-24 size-96 rounded-full bg-lavender/60 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-16 size-96 rounded-full bg-sun/40 blur-3xl" />
        <h2 className="relative mx-auto max-w-4xl text-[clamp(2.4rem,6.5vw,5.5rem)] font-semibold leading-[0.95] tracking-[-0.05em]">
          Big companies are built in focused weeks.
        </h2>
        <p className="relative mx-auto mt-6 max-w-lg text-lg text-white/85">
          Start with yours. Two minutes to set up, then fill your week and check your next idea.
        </p>
        <div className="relative mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/intake"
            className="group inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 text-sm font-semibold text-charcoal shadow-[0_18px_40px_-16px_rgba(23,25,35,0.6)] transition-transform duration-300 hover:-translate-y-0.5"
          >
            Get started
            <Icon name="arrow" className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          <Link href="/demo/dashboard" className="rounded-full px-6 py-4 text-sm font-semibold text-white/90 ring-1 ring-white/40 transition-colors hover:bg-white/10">
            Take the guided tour (sample data)
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

export function Home({ model }: { model: string | null }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="demo-root relative isolate flex min-h-svh flex-1 flex-col bg-cloud font-sans text-charcoal antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <SiteBar
          nav={
            <nav aria-label="Primary" className="hidden md:block">
              <ul className="flex items-center gap-7 text-sm text-slate">
                {NAV.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="transition-colors hover:text-charcoal">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          }
        >
          <Link href="/intake" className="rounded-full bg-charcoal px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-electric">
            Get started
          </Link>
        </SiteBar>
        <main id="main" className="flex-1">
          <Hero model={model} />
          <Ticker />
          <HowItWorks />
          <Story live={{ model }} />
          <Today />
          <Closing />
        </main>
        <footer className="border-t border-charcoal/[0.07] px-5 py-10">
          <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-5 text-sm text-quiet sm:flex-row">
            <div className="flex items-center gap-2.5">
              <Mark className="size-6 text-charcoal" />
              <span>Early preview. AI suggestions are advice; you make every call.</span>
            </div>
            <span>Built for the HETIC AI Agents for Founders Challenge 2026</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
