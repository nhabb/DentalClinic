/**
 * A website section's heading: the title, set in Fraunces for the few large
 * headings that open a section, and an optional paragraph under it. No
 * numbers or labels above it: the title says what the section is.
 */
export function SectionHeading({
  id,
  title,
  intro,
  className = "",
}: {
  /** For aria-labelledby on the section. */
  id?: string;
  title: string;
  intro?: string;
  className?: string;
}) {
  return (
    <div className={`max-w-2xl ${className}`}>
      <h2 id={id} className="font-display text-3xl font-normal leading-[1.15] tracking-tight text-ink-950 sm:text-[2.5rem]">
        {title}
      </h2>
      {intro && <p className="mt-4 text-base leading-relaxed text-ink-600 sm:text-lg">{intro}</p>}
    </div>
  );
}
