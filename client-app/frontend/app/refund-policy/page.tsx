"use client";

import { LegalPage } from "@/components/legal/LegalPage";

/** Refund and Cancellation Policy: the text is in the translations under `refundPolicy`. */
export default function RefundPolicyPage() {
  return <LegalPage namespace="refundPolicy" sections={5} path="/refund-policy" />;
}
