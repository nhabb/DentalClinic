import { ComponentType, ReactNode } from "react";

interface EmptyStateProps {
  /** Accepted for older call sites; no longer drawn. */
  icon?: ComponentType<{ className?: string }>;
  /** One plain sentence: what is empty. */
  title: string;
  /** Rarely needed: a second sentence when the first cannot say it all. */
  description?: string;
  /** The one action that fills the list, when there is one. */
  action?: ReactNode;
}

/** What an empty list says: a sentence and, when it helps, the way to fill it. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm text-ink-600">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
