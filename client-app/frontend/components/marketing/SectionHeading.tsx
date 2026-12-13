/**
 * A numbered section heading: "01 — EYEBROW", then the title in Fraunces.
 * `data-reveal` lets it fade in when scrolled to (MarketingPage).
 */
export function SectionHeading({
  num,
  eyebrow,
  title,
  subtitle,
  tone = "onLight",
  align = "center",
}: {
  num: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  tone?: "onLight" | "onDark";
  align?: "center" | "start";
}) {
  const dark = tone === "onDark";
  const centred = align === "center";
  return (
    <div className={centred ? "mx-auto max-w-3xl text-center" : "max-w-2xl"} data-reveal>
      <p
        className={`flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] ${centred ? "justify-center" : ""} ${
          dark ? "text-leaf-300" : "text-brand-600"
        }`}
      >
        <span className={`tabular-nums ${dark ? "text-white/40" : "text-ink-400"}`}>{num}</span>
        <span aria-hidden className={`h-px w-8 ${dark ? "bg-white/25" : "bg-ink-300"}`} />
        {eyebrow}
      </p>
      <h2
        className={`mt-5 font-display text-4xl font-medium leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem] ${
          dark ? "text-white" : "text-ink-950"
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-6 text-base leading-relaxed sm:text-lg ${centred ? "mx-auto max-w-2xl" : ""} ${dark ? "text-white/60" : "text-ink-500"}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
