import type { ReactNode } from "react";

interface Props {
  title: string;
  subtitle?: string;
  /** Small line above the title: a breadcrumb back to the list. */
  eyebrow?: ReactNode;
  /** The page's actions, right-aligned; they wrap under the title on a phone. */
  actions?: ReactNode;
}

/** The bar at the top of every console page: where you are and what you can do here. */
export function PageHeader({ title, subtitle, eyebrow, actions }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-ink-200 bg-card">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="min-w-0">
          {eyebrow && <div className="mb-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-ink-500">{eyebrow}</div>}
          <h1 className="truncate text-xl font-semibold text-ink-900">{title}</h1>
          {subtitle && <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
