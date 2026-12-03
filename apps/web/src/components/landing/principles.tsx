import { principles } from "@/content/landing";

export function Principles() {
  return (
    <section aria-labelledby="principles-title" className="border-t border-line bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-paper/60">
            How it is designed to behave
          </p>
          <h2 id="principles-title" className="mt-3 font-display text-4xl leading-[1.05] sm:text-5xl">
            A cofounder you can argue with, and overrule.
          </h2>
        </div>
        <ul className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-paper/15 sm:grid-cols-2">
          {principles.map((principle) => (
            <li key={principle.title} className="bg-ink p-7 sm:p-8">
              <h3 className="text-lg font-semibold">{principle.title}</h3>
              <p className="mt-2 leading-relaxed text-paper/70">{principle.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
