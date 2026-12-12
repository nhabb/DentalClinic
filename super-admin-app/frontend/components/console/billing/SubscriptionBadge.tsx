import { Badge } from "@/components/ui/Badge";
import { STATUS_LABEL, STATUS_TONE, daysLine, type SubscriptionState } from "@/lib/billing";

/** The status as a badge, with the days left or overdue beneath it. */
export function SubscriptionBadge({ state, withDays = true }: { state: SubscriptionState; withDays?: boolean }) {
  const line = withDays ? daysLine(state) : null;
  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <Badge tone={STATUS_TONE[state.status]}>{STATUS_LABEL[state.status]}</Badge>
      {line && <span className="text-[11px] text-ink-400">{line}</span>}
    </span>
  );
}
