"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { FLAT_TONE, WeekCube, type CubeBlock, type CubePlace } from "@/components/cube/week-cube";
import { AgentCard, AGENT_ORDER } from "@/components/agents/agents";
import { MaskLine } from "@/components/demo/landing";
import { btnHero, btnPrimary, btnSecondary, EASE, Eyebrow, Icon, Reveal, type IconName, VerdictGlyph } from "@/components/demo/ui";
import { comingNext, homeBox, howItWorks, mondayExample, PILE_LABEL, workingToday, type MondayPile } from "@/content/home";
import { DotField } from "@/components/visual/dot-field";

import { SectionLink, SiteShell } from "./shell";

/**
 * The home page and the How it works page. The only live value is the model's name,
 * passed in from the API's /ai/status. The box in the hero is hand-written content the
 * visitor plays with; the page never says a model sorted it. Copy is kept short on
 * purpose: a line, not a paragraph.
 */

const PLACE: Record<MondayPile, CubePlace> = { "this-week": "in", later: "aside", drop: "gone" };
const ALL = mondayExample.tasks.map((t) => t.id);
const PILE_TONE: Record<MondayPile, string> = { "this-week": "bg-go text-white", later: "bg-sun text-charcoal", drop: "bg-cut text-white" };
const VERB_TONE = { DO: "bg-go text-white", DEFER: "bg-sun text-charcoal", DROP: "bg-cut text-white" } as const;

function MondayCube() {
  const [ids, setIds] = useState<string[]>([]);
  const [sorted, setSorted] = useState(false);
  const box = homeBox(ids, sorted);
  const blocks: CubeBlock[] = mondayExample.tasks
    .filter((t) => ids.includes(t.id))
    .map((t) => ({ id: t.id, label: t.label, hours: t.hours, tone: t.tone, place: sorted ? PLACE[t.pile] : "in" }));

  const toggle = (id: string) => {
    setSorted(false);
    setIds((now) => (now.includes(id) ? now.filter((i) => i !== id) : [...now, id]));
  };
  const sort = () => {
    if (ids.length === 0) setIds(ALL);
    setSorted(true);
  };

  return (
    <div>
      <div className="relative mx-auto h-[400px] w-full max-w-[560px] sm:h-[480px] lg:h-[540px]">
        <WeekCube
          playful
          capacity={mondayExample.capacityHours}
          blocks={blocks}
          status={box.status}
          className="h-full w-full"
          sceneClassName="translate-y-4 scale-[0.52] sm:translate-y-0 sm:scale-[0.78] lg:scale-90"
        />
      </div>

      <div className="flex flex-col items-center gap-4 text-center">
        <ul className="flex max-w-xl flex-wrap justify-center gap-2" aria-label="Tasks for this week">
          {mondayExample.tasks.map((t) => {
            const on = ids.includes(t.id);
            return (
              <li key={t.id}>
                <motion.button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(t.id)}
                  whileHover={{ scale: 1.05, rotate: on ? 0 : -1.5 }}
                  whileTap={{ scale: 0.9 }}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
                    on ? "border-charcoal bg-charcoal text-white" : "border-charcoal/10 bg-white text-charcoal hover:border-charcoal/40"
                  }`}
                >
                  <span className={`size-2.5 rounded-full ${FLAT_TONE[t.tone]}`} aria-hidden />
                  {t.label}
                  <span className={`font-mono text-xs ${on ? "text-white/60" : "text-quiet"}`}>{t.hours}h</span>
                </motion.button>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap justify-center gap-2">
          {ids.length < ALL.length ? (
            <button type="button" onClick={() => (setSorted(false), setIds(ALL))} className={btnSecondary}>
              <Icon name="plus" className="size-4" />
              Pour in everything
            </button>
          ) : null}
          {!sorted ? (
            <button type="button" onClick={sort} className={btnPrimary}>
              <Icon name="spark" className="size-4" />
              Sort my week
            </button>
          ) : null}
          {ids.length > 0 ? (
            <button type="button" onClick={() => (setSorted(false), setIds([]))} className={btnSecondary}>
              <Icon name="reset" className="size-4" />
              Empty
            </button>
          ) : null}
        </div>
        <p aria-live="polite" className="text-sm font-medium text-slate">
          {box.text}
        </p>
      </div>

      <AnimatePresence initial={false}>
        {sorted ? (
          <motion.ul
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mx-auto mt-5 grid max-w-md gap-1.5"
          >
            {mondayExample.tasks
              .filter((t) => ids.includes(t.id))
              .map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-white/90 px-3.5 py-2.5 text-left ring-1 ring-charcoal/[0.06] backdrop-blur">
                  <span className={`size-2.5 shrink-0 rounded-full ${FLAT_TONE[t.tone]}`} aria-hidden />
                  <span className="min-w-0 flex-1 text-sm font-medium text-charcoal">{t.label}</span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${PILE_TONE[t.pile]}`}>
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
    <section className="px-3 pt-4 sm:px-5">
      <div className="relative mx-auto min-h-[min(880px,94svh)] max-w-[1400px] overflow-hidden rounded-[36px] bg-[#07090b] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1.2px)] bg-[length:7px_7px]" aria-hidden />
        <div aria-hidden className="absolute -right-40 top-10 size-[560px] rounded-full bg-electric/10 blur-[120px]" />
        <DotField shape="blob" center={[0.74, 0.5]} mobileCenter={[0.5, 0.27]} size={0.62} cell={5} className="absolute inset-0" />

        <div className="pointer-events-none absolute inset-x-6 top-6 flex justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-white/45 sm:inset-x-8">
          <span>The Anti-Roadmap</span>
          <span className="hidden sm:inline">4 AI agents · DO / DEFER / DROP</span>
        </div>

        <div className="relative z-10 flex min-h-[min(880px,94svh)] flex-col justify-end px-6 pb-10 pt-[58svh] sm:px-10 sm:pb-14 md:pt-28 lg:w-[58%] lg:justify-center lg:px-14">
          <figure className="relative">
            <span aria-hidden className="absolute -left-1 -top-12 select-none font-serif text-[6rem] leading-none text-electric sm:-top-16 sm:text-[8rem]">
              &ldquo;
            </span>
            <h1 className="relative font-serif text-[clamp(2.3rem,4.4vw,4.1rem)] font-normal italic leading-[1.02] tracking-[-0.01em]">
              <MaskLine delay={0.15}>Every great company</MaskLine>{" "}
              <MaskLine delay={0.27}>
                said{" "}
                <span className="rounded-xl border border-cut bg-cut/20 px-2.5 text-white shadow-[0_0_30px_rgba(224,68,47,0.4)]">no</span> to
              </MaskLine>{" "}
              <MaskLine delay={0.39}>almost everything.</MaskLine>
            </h1>
          </figure>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.6 }}>
            <p className="mt-10 border-l-4 border-electric pl-4 text-[clamp(1rem,1.6vw,1.3rem)] font-bold uppercase leading-snug tracking-[0.1em]">
              Build yours.
              <br />
              One focused week at a time.
            </p>
            <p className="mt-8 flex flex-wrap items-center gap-2 text-white/70">
              <span className="sr-only">Every new idea gets one answer: </span>
              {(["DO", "DEFER", "DROP"] as const).map((v) => (
                <span key={v} className={`rounded-full px-3.5 py-1 text-sm font-extrabold tracking-wide ${VERB_TONE[v]}`}>
                  {v}
                </span>
              ))}
              <span className="ml-1">You decide.</span>
            </p>
            <div className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link href="/intake" className={btnHero}>
                Get started
                <Icon name="arrow" className="size-5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <SectionLink id="team" className={ghost}>
                Meet your AI agents
              </SectionLink>
            </div>
            <p className="mt-8 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">
              <span className={`size-2 rounded-full ${model ? "animate-pulse bg-electric" : "bg-white/30"}`} aria-hidden />
              {model ? <span>Live AI · {model}</span> : <span className="normal-case tracking-normal">The AI review is switched off on this server right now.</span>}
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function TryIt() {
  return (
    <section className="px-5 py-24 sm:py-32">
      <div className="mx-auto grid max-w-[1320px] items-center gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <Eyebrow>Try it</Eyebrow>
          <h2 className="mt-4 text-[clamp(2.4rem,5vw,4.4rem)] font-semibold leading-[0.95] tracking-[-0.05em]">
            Too much for <span className="text-quiet">one week?</span>
          </h2>
          <p className="mt-4 text-lg text-slate">Tap tasks in. Sort. Drag the box.</p>
        </Reveal>
        <div className="lg:col-span-7">
          <MondayCube />
        </div>
      </div>
    </section>
  );
}

function Team() {
  return (
    <section id="team" className="scroll-mt-24 px-5 py-24 sm:py-32">
      <div className="mx-auto max-w-[1320px]">
        <Reveal className="text-center">
          <Eyebrow>The Anti-Roadmap</Eyebrow>
          <h2 className="mt-4 text-[clamp(2.2rem,4.8vw,4.2rem)] font-semibold leading-[0.95] tracking-[-0.05em]">Your 4 AI agents.</h2>
          <p className="mt-4 text-lg text-slate">Four views. One answer. Your call.</p>
        </Reveal>
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AGENT_ORDER.map((role, i) => (
            <Reveal key={role} delay={i * 0.08}>
              <li className="h-full">
                <AgentCard role={role} />
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

const ANSWERS = [
  { v: "DO", line: "Worth it. Now.", tone: "bg-go text-white" },
  { v: "DEFER", line: "Good idea. Later.", tone: "bg-sun text-charcoal" },
  { v: "DROP", line: "Not worth your week.", tone: "bg-cut text-white" },
] as const;

function Answers() {
  return (
    <section className="px-5 pb-24 sm:pb-32">
      <ul className="mx-auto grid max-w-[1320px] gap-4 md:grid-cols-3">
        {ANSWERS.map((a, i) => (
          <Reveal key={a.v} delay={i * 0.08}>
            <motion.li whileHover={{ scale: 1.02 }} className={`flex h-full flex-col justify-between gap-16 rounded-[32px] p-8 sm:p-10 ${a.tone}`}>
              <VerdictGlyph verdict={a.v} className="size-10" />
              <div>
                <p className="text-5xl font-semibold tracking-[-0.04em] sm:text-6xl">{a.v}</p>
                <p className="mt-2 text-lg opacity-85">{a.line}</p>
              </div>
            </motion.li>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

// One small icon per step; colours echo the pages they lead to (green week, yellow defer).
const STEP_LOOK: Record<(typeof howItWorks)[number]["step"], { icon: IconName; tone: string }> = {
  "01": { icon: "pen", tone: "bg-electric-soft text-electric-ink" },
  "02": { icon: "calendar", tone: "bg-go-soft text-go" },
  "03": { icon: "users", tone: "bg-lavender-soft text-charcoal" },
  "04": { icon: "question", tone: "bg-sun-soft text-charcoal" },
  "05": { icon: "check", tone: "bg-charcoal text-electric" },
};

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 px-5 py-20 sm:py-28">
      <div className="mx-auto max-w-[1320px]">
        <Reveal className="max-w-3xl">
          <Eyebrow>How it works</Eyebrow>
          <h1 className="mt-4 text-[clamp(2.6rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.05em]">
            Five steps. <span className="text-quiet">You decide.</span>
          </h1>
        </Reveal>
        <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {howItWorks.map((item, i) => (
            <Reveal key={item.step} delay={i * 0.08}>
              <motion.li whileHover={{ scale: 1.02 }} className="flex h-full flex-col rounded-[28px] bg-white p-7 ring-1 ring-charcoal/[0.06]">
                <div className="flex items-center justify-between">
                  <span className={`grid size-12 place-items-center rounded-2xl ${STEP_LOOK[item.step].tone}`}>
                    <Icon name={STEP_LOOK[item.step].icon} className="size-5" />
                  </span>
                  <span className="font-mono text-sm text-quiet">{item.step}</span>
                </div>
                <h2 className="mt-8 text-2xl font-semibold tracking-tight">{item.title}</h2>
                <p className="mt-2 text-slate">{item.body}</p>
              </motion.li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Today() {
  return (
    <section id="today" className="scroll-mt-24 px-5 pb-20 sm:pb-28">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-4 lg:grid-cols-3">
        <Reveal className="rounded-[32px] bg-charcoal p-8 text-white sm:p-10 lg:col-span-2">
          <Eyebrow className="text-white/50">Works today</Eyebrow>
          <ul className="mt-6 flex flex-wrap gap-2">
            {workingToday.map((title) => (
              <li key={title} className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 font-medium">
                <Icon name="check" className="size-4 text-electric" />
                {title}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal className="rounded-[32px] bg-sun p-8 sm:p-10" delay={0.1}>
          <Eyebrow className="text-charcoal/60">Coming next</Eyebrow>
          <ul className="mt-6 flex flex-wrap gap-2">
            {comingNext.map((title) => (
              <li key={title} className="rounded-full bg-charcoal/10 px-4 py-2 font-medium">
                {title}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function Closing({ secondary }: { secondary: ReactNode }) {
  return (
    <section className="relative overflow-hidden px-5 pb-28">
      <Reveal className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[40px] bg-charcoal px-6 py-24 text-center text-white sm:px-12 sm:py-32">
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1.2px)] bg-[length:7px_7px]" aria-hidden />
        <DotField shape="torus" cell={6} size={0.95} className="absolute inset-0 opacity-40" speed={0.6} />
        <h2 className="relative mx-auto max-w-4xl text-[clamp(2.2rem,5vw,4.4rem)] font-semibold leading-[0.95] tracking-[-0.05em]">
          Say no. <span className="text-electric">Build what matters.</span>
        </h2>
        <div className="relative mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/intake"
            className="group inline-flex items-center gap-3 rounded-full bg-electric px-9 py-5 text-base font-extrabold uppercase tracking-[0.12em] text-charcoal ring-4 ring-electric/20 transition-transform duration-300 hover:scale-[1.03]"
          >
            Get started
            <Icon name="arrow" className="size-5 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          {secondary}
        </div>
      </Reveal>
    </section>
  );
}

const ghost = "rounded-full px-6 py-4 text-sm font-bold uppercase tracking-[0.08em] text-white ring-2 ring-white/30 transition-colors hover:bg-white/10";

export function Home({ model }: { model: string | null }) {
  return (
    <SiteShell>
      <Hero model={model} />
      <Team />
      <TryIt />
      <Answers />
      <Closing
        secondary={
          <Link href="/how-it-works" className={ghost}>
            How it works
          </Link>
        }
      />
    </SiteShell>
  );
}

export function HowItWorksPage() {
  return (
    <SiteShell>
      <HowItWorks />
      <Today />
      <Closing
        secondary={
          <SectionLink id="team" className={ghost}>
            Meet your AI agents
          </SectionLink>
        }
      />
    </SiteShell>
  );
}
