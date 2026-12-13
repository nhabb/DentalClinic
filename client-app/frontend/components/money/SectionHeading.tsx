/** A Money section's title and the one line that says what the list is. */
export function SectionHeading({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="font-display text-lg font-bold text-ink-900">{title}</h2>
      <p className="mt-0.5 text-sm text-ink-500">{text}</p>
    </div>
  );
}
