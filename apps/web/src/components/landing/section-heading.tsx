type SectionHeadingProps = {
  id: string;
  eyebrow: string;
  title: string;
  intro?: string;
};

export function SectionHeading({ id, eyebrow, title, intro }: SectionHeadingProps) {
  return (
    <div className="max-w-2xl">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-muted">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-3 font-display text-4xl leading-[1.05] text-ink sm:text-5xl"
      >
        {title}
      </h2>
      {intro ? <p className="mt-4 text-lg leading-relaxed text-ink-soft">{intro}</p> : null}
    </div>
  );
}
