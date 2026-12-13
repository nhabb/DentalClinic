import { ComponentType, ReactNode } from "react";

interface EmptyStateProps {
  /** Accepted for compatibility; an empty list needs no picture. */
  icon?: ComponentType<{ className?: string }>;
  /** What will appear here, as a sentence ("No invoices yet."). */
  title: string;
  /** Optional second sentence, muted. */
  description?: string;
  /** The one action that fills the list, as a normal button or link. */
  action?: ReactNode;
}

/** A plain line where a list has nothing to show, and the way to fill it. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="text-sm text-ink-800 text-pretty">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-sm text-ink-500 text-pretty">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
