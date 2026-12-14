"use client";

import { useEffect, useState } from "react";
import { fetchPublicPlans, type PublicPlan } from "@/lib/api/subscription";

// One read of the price list per page load, shared by the menu, the locked
// screens and the subscription page.
let plans: Promise<PublicPlan[]> | null = null;

function loadPlans(): Promise<PublicPlan[]> {
  plans ??= fetchPublicPlans().catch(() => {
    plans = null; // a failed read is asked again next time
    return [];
  });
  return plans;
}

/** The plans Basmaflow offers, smallest first (the API's order). Read only once `enabled`. */
export function usePlans(enabled = true): { plans: PublicPlan[]; loading: boolean } {
  const [list, setList] = useState<PublicPlan[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadPlans().then((p) => {
      if (!alive) return;
      setList(p);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [enabled]);
  return { plans: list, loading };
}

/** The first offered plan that includes the feature: the one to suggest. */
export function planWithFeature(plans: readonly PublicPlan[], feature: string): PublicPlan | null {
  return plans.find((p) => (p.features ?? []).includes(feature)) ?? null;
}
