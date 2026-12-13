"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import type { MoneyHomeSection } from "@/app/admin/money/page";

/**
 * What the old money pages (/admin/billing, /admin/payments, /admin/quotes)
 * render now: a link carrying `?patient=<id>` (with `bill=`, `replace=`,
 * `receive=`, `refund=`, `new=bill`) opens that patient's money file, which
 * reads those; anything else opens Money on the section that page used to be.
 */
export function ForwardToMoney({ section }: { section: MoneyHomeSection }) {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const patient = Number(params.get("patient"));
    if (patient) {
      params.delete("patient");
      params.delete("view");
      const rest = params.toString();
      router.replace(`/admin/billing/patient/${patient}${rest ? `?${rest}` : ""}`);
      return;
    }
    // The billing page's old Plans tab is the quotes list.
    const target = params.get("view") === "plans" ? "quotes" : section;
    router.replace(`/admin/money?section=${target}`);
  }, [router, section]);

  return <LoadingSpinner />;
}
