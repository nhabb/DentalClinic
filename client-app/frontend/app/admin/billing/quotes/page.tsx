"use client";

import { ForwardToMoney } from "@/components/money/ForwardToMoney";

/**
 * An old address of the quotes list, kept so bookmarks keep working: it opens
 * Money's Quotes, or the patient's money file for a link carrying `?patient=`.
 */
export default function QuotesRedirect() {
  return <ForwardToMoney section="quotes" />;
}
