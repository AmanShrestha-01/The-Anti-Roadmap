import { SiteBar } from "@/components/brand/site-bar";

export default function IntakeLayout({ children }: LayoutProps<"/intake">) {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_40%,transparent)]"
      >
        <div className="absolute -right-[10%] -top-[30%] size-[60vw] max-w-[760px] rounded-full bg-[radial-gradient(closest-side,rgba(110,231,210,0.4),transparent)] blur-2xl" />
        <div className="absolute -left-[15%] top-[10%] size-[45vw] max-w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(249,214,107,0.3),transparent)] blur-2xl" />
      </div>
      <SiteBar>
        <span className="rounded-full bg-electric-soft px-3 py-1.5 text-xs font-semibold text-electric-ink">
          Set up your company
        </span>
      </SiteBar>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-24 pt-10 sm:px-8 lg:pt-14">
        {children}
      </main>
    </div>
  );
}
