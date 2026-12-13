"use client";

import { ForwardToMoney } from "@/components/money/ForwardToMoney";

/** Billing is a section of Money now; old links still land on the right place. */
export default function BillingPage() {
  return <ForwardToMoney section="invoices" />;
}
