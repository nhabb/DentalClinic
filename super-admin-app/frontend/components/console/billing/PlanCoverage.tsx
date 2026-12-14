"use client";

import { Fragment, useState } from "react";
import { Check, ChevronRight, Minus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ErrorNote } from "@/components/console/ErrorNote";
import { PLAN_FEATURES, type Plan } from "@/lib/billing";
import { cn } from "@/lib/utils";
import coverage from "@/lib/plan-coverage.json";

type Place = { where: string; needs: string[] };

/**
 * What each plan unlocks, down to every API route and every screen or button
 * of the clinic app, with a tick per offered plan. The lists come from
 * `npm run plans:check -- --write` in the clinic backend, which reads the
 * routes' guards and the app's permission checks and reports any place a plan
 * would not be kept (a feature route nobody guards, a button calling a
 * feature's API without checking it). Run it again after changing routes or screens.
 */
export function PlanCoverage({ plans }: { plans: Plan[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const offered = plans.filter((p) => p.is_active);
  const label = (key: string) => PLAN_FEATURES.find((f) => f.key === key)?.label ?? key;
  const tick = (on: boolean) =>
    on ? (
      <Check aria-label="Included" className="mx-auto size-4 text-leaf-600" />
    ) : (
      <Minus aria-label="Not included" className="mx-auto size-4 text-ink-300" />
    );

  return (
    <div className="space-y-3">
      {coverage.problems.length > 0 ? (
        <ErrorNote message={`${coverage.problems.length} place(s) where a plan would not be kept: ${coverage.problems.join("; ")}`} />
      ) : (
        <p className="text-sm text-leaf-700">
          Checked: every feature&apos;s API routes are guarded, and every screen or button that calls one checks the plan.
        </p>
      )}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-ink-200 text-[13px] text-ink-500">
              <th className="px-4 py-2.5 text-start font-medium">Feature</th>
              <th className="px-3 py-2.5 text-end font-medium">API routes</th>
              <th className="px-3 py-2.5 text-end font-medium">Screens and buttons</th>
              {offered.map((p) => (
                <th key={p.id} className="px-3 py-2.5 text-center font-medium">
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-ink-100">
              <td className="px-4 py-2.5 text-ink-900">Core: appointments, patients, Dental Plan, money, staff</td>
              <td className="px-3 py-2.5 text-end tabular-nums text-ink-700">{coverage.core.api}</td>
              <td className="px-3 py-2.5 text-end tabular-nums text-ink-700">{coverage.core.ui}</td>
              {offered.map((p) => (
                <td key={p.id} className="px-3 py-2.5">
                  {tick(true)}
                </td>
              ))}
            </tr>
            {coverage.features.map((f) => {
              const expanded = open === f.feature;
              return (
                <Fragment key={f.feature}>
                  <tr
                    className="cursor-pointer border-b border-ink-100 hover:bg-ink-50"
                    onClick={() => setOpen(expanded ? null : f.feature)}
                    aria-expanded={expanded}
                  >
                    <td className="px-4 py-2.5 text-ink-900">
                      <span className="inline-flex items-center gap-1.5">
                        <ChevronRight aria-hidden className={cn("size-3.5 text-ink-400 transition-transform", expanded && "rotate-90")} />
                        {label(f.feature)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-ink-700">{f.api.length}</td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-ink-700">{f.ui.length}</td>
                    {offered.map((p) => (
                      <td key={p.id} className="px-3 py-2.5">
                        {tick(p.features.includes(f.feature))}
                      </td>
                    ))}
                  </tr>
                  {expanded && (
                    <tr className="border-b border-ink-100 bg-ink-50/60">
                      <td colSpan={3 + offered.length} className="px-4 py-3">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <PlaceList title="API routes" places={f.api} />
                          <PlaceList title="Screens and buttons in the clinic app" places={f.ui} />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </Card>
      {coverage.exceptions.length > 0 && (
        <p className="text-xs text-ink-500">Public on purpose: {coverage.exceptions.join("; ")}.</p>
      )}
    </div>
  );
}

function PlaceList({ title, places }: { title: string; places: Place[] }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-ink-500">{title}</p>
      <ul className="max-h-56 space-y-0.5 overflow-auto font-mono text-xs text-ink-700">
        {places.map((p) => (
          <li key={p.where + p.needs.join()} className="flex justify-between gap-3">
            <span className="truncate">{p.where}</span>
            <span className="shrink-0 text-ink-400">{p.needs.join(", ")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
