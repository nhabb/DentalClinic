import type { ReactNode } from "react";

/**
 * One section of Settings: its title and what it is for, an optional action
 * on the right (Add branch…), then its content. The section names itself, so
 * the cards inside it carry no header of their own.
 */
export function SettingsSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-200/70 pb-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight text-ink-900">{title}</h2>
          {description && <p className="mt-1 max-w-2xl text-sm text-ink-500">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/** For a role that may look but not change: said once, above the form. */
export function ReadOnlyNote({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-ink-50 px-3.5 py-2.5 text-xs text-ink-600">{children}</p>;
}
