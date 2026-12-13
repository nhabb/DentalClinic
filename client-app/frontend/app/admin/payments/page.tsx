"use client";

import { ForwardToMoney } from "@/components/money/ForwardToMoney";

/** Payments is a section of Money now; old links still land on the right place. */
export default function PaymentsPage() {
  return <ForwardToMoney section="unpaid" />;
}
