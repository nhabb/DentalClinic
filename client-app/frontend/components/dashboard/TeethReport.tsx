"use client";

import { useMemo, useState, useCallback, useRef, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { FaTimes } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import type { ToothState } from "@/components/dental/ToothChart";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { OTHER, SERIES } from "@/components/dashboard/chart-kit";

const ToothModel3D = dynamic(() => import("@/components/dental/ToothModel3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] items-center justify-center rounded-md bg-ink-50">
      <LoadingSpinner />
    </div>
  ),
});

/* ──────────────────────────────────────────────────────────────────────────
 * Aggregated per-tooth report across every patient's dental records.
 * Hover a tooth for a transient report, click to pin it.
 * ────────────────────────────────────────────────────────────────────────── */
export interface RecordRow {
  id: number;
  date: string;
  tooth: string;
  procedure: string;
  status: "completed" | "planned" | "missing";
  patientId: number;
  patientName: string;
  doctorId: number;
}

interface ToothAgg {
  fdi: string;
  completed: number;
  planned: number;
  missing: number;
  procedures: Record<string, number>;
  patients: Map<number, string>;
  lastDate: string;
}

function toothName(fdi: string, t: (k: string) => string) {
  const q = Number(fdi[0]);
  const pos = Number(fdi[1]);
  const quadrant =
    q === 1 ? t("adminDashboard.upperRight") : q === 2 ? t("adminDashboard.upperLeft") : q === 3 ? t("adminDashboard.lowerLeft") : t("adminDashboard.lowerRight");
  const name =
    pos === 1 ? t("adminDashboard.toothCentralIncisor") : pos === 2 ? t("adminDashboard.toothLateralIncisor") : pos === 3 ? t("adminDashboard.toothCanine")
    : pos === 4 ? t("adminDashboard.toothFirstPremolar") : pos === 5 ? t("adminDashboard.toothSecondPremolar") : pos === 6 ? t("adminDashboard.toothFirstMolar")
    : pos === 7 ? t("adminDashboard.toothSecondMolar") : t("adminDashboard.toothThirdMolar");
  return `${quadrant} · ${name}`;
}

/** A small heading inside the report panel. */
const PanelLabel = ({ children }: { children: ReactNode }) => <p className="mb-1.5 text-[13px] font-medium text-ink-700">{children}</p>;

export default function TeethReport({ records }: { records: RecordRow[] }) {
  const { t, language } = useTranslation();
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  // Hover is a *preview*: it only switches the panel once the pointer has rested
  // on a tooth, never while the model is being dragged, and a pinned tooth wins.
  const hoverTimer = useRef<number | null>(null);
  const dragging = useRef(false);
  const settleHover = useCallback((fdi: string | null, delay: number) => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setHovered(fdi), delay);
  }, []);
  const onHover = useCallback((fdi: string | null) => {
    if (dragging.current) return;
    settleHover(fdi, fdi ? 250 : 150);
  }, [settleHover]);
  const clearHover = useCallback(() => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    setHovered(null);
  }, []);
  // A hovered list row unmounts when the panel switches to a pinned tooth, so its
  // mouse-leave never fires; reset the transient hover whenever the pin changes.
  const pin = useCallback((fdi: string | null) => { setPinned(fdi); clearHover(); }, [clearHover]);

  /* Filters: what kind of work to show, and which procedure */
  const [statusFilter, setStatusFilter] = useState<"all" | "treated" | "planned" | "missing">("all");
  const [procFilter, setProcFilter] = useState<string | null>(null);
  const procedureOptions = useMemo(() => {
    const c: Record<string, number> = {};
    records.forEach((r) => { if (r.tooth && r.status !== "missing") c[r.procedure] = (c[r.procedure] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([p]) => p);
  }, [records]);
  const visible = useMemo(
    () =>
      records.filter(
        (r) =>
          (procFilter === null || r.procedure === procFilter) &&
          (statusFilter === "all" || (statusFilter === "treated" ? r.status === "completed" : r.status === statusFilter)),
      ),
    [records, statusFilter, procFilter],
  );

  const agg = useMemo(() => {
    const byTooth: Record<string, ToothAgg> = {};
    const procedures: Record<string, number> = {};
    for (const r of visible) {
      if (!r.tooth) continue;
      const a = (byTooth[r.tooth] ??= { fdi: r.tooth, completed: 0, planned: 0, missing: 0, procedures: {}, patients: new Map(), lastDate: "" });
      a[r.status] += 1;
      if (r.status !== "missing") {
        a.procedures[r.procedure] = (a.procedures[r.procedure] || 0) + 1;
        procedures[r.procedure] = (procedures[r.procedure] || 0) + 1;
      }
      a.patients.set(r.patientId, r.patientName);
      if (r.date > a.lastDate) a.lastDate = r.date;
    }
    const teeth: Record<string, ToothState> = {};
    for (const a of Object.values(byTooth)) {
      const total = a.completed + a.planned;
      teeth[a.fdi] = {
        status: a.completed > 0 ? "treated" : a.planned > 0 ? "planned" : "missing",
        label: `${total} ${t("adminDashboard.treatmentsWord")} · ${a.patients.size} ${t("adminDashboard.patientsWord")}`,
        treatments: Object.entries(a.procedures)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 6)
          .map(([p, n]) => ({ procedure: n > 1 ? `${p} ×${n}` : p, status: "completed" as const })),
      };
    }
    const ranked = Object.values(byTooth)
      .map((a) => ({ ...a, total: a.completed + a.planned }))
      .sort((x, y) => y.total - x.total || x.fdi.localeCompare(y.fdi));
    const procColor: Record<string, string> = {};
    Object.entries(procedures).sort((x, y) => y[1] - x[1]).forEach(([p], i) => (procColor[p] = SERIES[Math.min(i, SERIES.length - 1)]));
    return { byTooth, teeth, ranked, procedures, procColor, totalTreatments: ranked.reduce((s, a) => s + a.total, 0) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, language]);

  const focus = pinned ?? hovered;
  const current = focus ? agg.byTooth[focus] : undefined;
  const fmtDate = (d: string) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : "—");
  const maxProc = Math.max(1, ...Object.values(current?.procedures ?? agg.procedures));

  const Bars = ({ rows }: { rows: [string, number][] }) => (
    <ul className="space-y-1.5">
      {rows.map(([name, n]) => (
        <li key={name}>
          <div className="mb-0.5 flex items-center justify-between gap-2 text-[13px]">
            <span className="truncate text-ink-700">{name}</span>
            <span className="tabular-nums text-ink-900">{n}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-ink-100">
            <div className="h-full rounded-sm" style={{ width: `${(n / maxProc) * 100}%`, background: agg.procColor[name] ?? OTHER }} />
          </div>
        </li>
      ))}
    </ul>
  );

  const selectClass = "h-9 rounded-lg border border-ink-200 bg-white px-2 text-[13px] text-ink-800 focus:border-brand-500 focus:outline-none";

  return (
    <section className="min-w-0 rounded-lg border border-ink-200 bg-white p-4 sm:p-5">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-900">{t("adminDashboard.teethReport")}</h3>
          <p className="mt-0.5 text-[13px] text-ink-500">{t("adminDashboard.teethHint")}</p>
        </div>
        {/* Close to the model's fixed colours (three.js cannot read the theme). */}
        <div className="flex items-center gap-3 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-brand-400" />{t("dentalChart.treated")}</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-honey-400" />{t("dentalChart.planned")}</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-ink-300" />{t("dentalChart.missing")}</span>
        </div>
      </header>

      {/* One row of filters: the kind of work, the procedure, a tooth */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-ink-200 bg-ink-50 p-0.5" role="group" aria-label={t("adminDashboard.show")}>
          {(
            [
              { v: "all", label: t("adminDashboard.allWork") },
              { v: "treated", label: t("dentalChart.treated") },
              { v: "planned", label: t("dentalChart.planned") },
              { v: "missing", label: t("dentalChart.missing") },
            ] as const
          ).map((o) => {
            const active = statusFilter === o.v;
            return (
              <button
                key={o.v}
                type="button"
                onClick={() => setStatusFilter(o.v)}
                aria-pressed={active}
                className={cn(
                  "h-8 whitespace-nowrap rounded-md px-3 text-[13px] font-medium",
                  active ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-600 hover:text-ink-900",
                )}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        {procedureOptions.length > 0 && (
          <select value={procFilter ?? ""} onChange={(e) => setProcFilter(e.target.value || null)} aria-label={t("adminDashboard.procedure")} className={selectClass}>
            <option value="">{t("adminDashboard.home.allProcedures")}</option>
            {procedureOptions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        )}
        <select value={pinned ?? ""} onChange={(e) => pin(e.target.value || null)} aria-label={t("adminDashboard.jumpToTooth")} className={cn(selectClass, "sm:ms-auto")}>
          <option value="">{t("adminDashboard.allTeeth")}</option>
          {agg.ranked.map((a) => (
            <option key={a.fdi} value={a.fdi}>{a.fdi} · {toothName(a.fdi, t)} ({a.total})</option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div
          className="rounded-md bg-ink-50 p-2"
          onPointerDown={() => { dragging.current = true; clearHover(); }}
          onPointerUp={() => { dragging.current = false; }}
          onPointerCancel={() => { dragging.current = false; }}
          onMouseLeave={() => { dragging.current = false; clearHover(); }}
        >
          <ToothModel3D
            teeth={agg.teeth}
            selected={pinned ? [pinned] : []}
            onToggle={(fdi) => pin(pinned === fdi ? null : fdi)}
            onHover={onHover}
            height={380}
            labels={{
              healthy: t("dentalChart.healthy"),
              treated: t("dentalChart.treated"),
              planned: t("dentalChart.planned"),
              missing: t("dentalChart.missing"),
              selected: t("dentalChart.selected"),
              front: t("dentalChart.viewFront"),
              upper: t("dentalChart.viewUpper"),
              lower: t("dentalChart.viewLower"),
              hint: t("dentalChart.dragHint"),
              credit: t("dentalChart.modelCredit"),
            }}
          />
        </div>

        {/* Report panel. Fixed height = viewer height, so hovering never reflows the page */}
        <aside className="flex h-[396px] flex-col overflow-y-auto rounded-md border border-ink-200 p-4">
          {current ? (
            <>
              <div className="mb-4 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] text-ink-500">
                    {t("dentalChart.toothCol")} {current.fdi}
                    {" · "}
                    <span className={pinned === current.fdi ? "text-brand-700" : undefined}>
                      {pinned === current.fdi ? t("adminDashboard.pinned") : t("adminDashboard.previewClickToPin")}
                    </span>
                  </p>
                  <p className="truncate text-sm font-semibold text-ink-900">{toothName(current.fdi, t)}</p>
                </div>
                {pinned === current.fdi && (
                  <button type="button" onClick={() => pin(null)} aria-label={t("common.close")} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700">
                    <FaTimes className="text-xs" />
                  </button>
                )}
              </div>
              <dl className="mb-4 grid grid-cols-3">
                {(
                  [
                    [t("appointments.completed"), current.completed],
                    [t("dentalChart.planned"), current.planned],
                    [t("adminDashboard.home.patientsLabel"), current.patients.size],
                  ] as const
                ).map(([label, value], i) => (
                  <div key={label} className={cn("min-w-0", i > 0 && "border-s border-ink-200 ps-3")}>
                    <dt className="truncate text-xs text-ink-500">{label}</dt>
                    <dd className="text-lg font-semibold tabular-nums text-ink-900">{value}</dd>
                  </div>
                ))}
              </dl>
              {Object.keys(current.procedures).length > 0 && (
                <div className="mb-4">
                  <PanelLabel>{t("adminDashboard.procedures")}</PanelLabel>
                  <Bars rows={Object.entries(current.procedures).sort((x, y) => y[1] - x[1]).slice(0, 6)} />
                </div>
              )}
              {current.missing > 0 && <p className="mb-3 text-[13px] text-ink-500">{t("adminDashboard.markedMissing")}: {current.missing}</p>}
              <dl className="mt-auto space-y-1 text-[13px]">
                <div className="flex gap-2">
                  <dt className="shrink-0 text-ink-500">{t("adminDashboard.lastTreated")}</dt>
                  <dd className="text-ink-900">{fmtDate(current.lastDate)}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 text-ink-500">{t("adminDashboard.home.patientsLabel")}</dt>
                  <dd className="min-w-0 truncate text-ink-700">
                    {Array.from(current.patients.values()).slice(0, 4).join(", ")}
                    {current.patients.size > 4 ? ` +${current.patients.size - 4}` : ""}
                  </dd>
                </div>
              </dl>
            </>
          ) : agg.ranked.length === 0 ? (
            <p className="m-auto text-center text-sm text-ink-500">{t("adminDashboard.noToothData")}</p>
          ) : (
            <>
              <p className="text-[13px] text-ink-500">{t("adminDashboard.allTeeth")}</p>
              <p className="text-2xl font-semibold tabular-nums text-ink-900">{agg.totalTreatments}</p>
              <p className="mb-4 text-[13px] text-ink-500">{t("adminDashboard.treatmentsWord")} · {agg.ranked.length} {t("adminDashboard.teethTouched")}</p>
              <PanelLabel>{t("adminDashboard.procedures")}</PanelLabel>
              <div className="mb-4">
                <Bars rows={Object.entries(agg.procedures).sort((x, y) => y[1] - x[1]).slice(0, 5)} />
              </div>
              <PanelLabel>{t("adminDashboard.topTeeth")}</PanelLabel>
              <ul>
                {agg.ranked.map((a) => (
                  <li key={a.fdi}>
                    <button
                      type="button"
                      onClick={() => pin(a.fdi)}
                      onMouseEnter={() => setHovered(a.fdi)}
                      onMouseLeave={() => setHovered(null)}
                      className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-start text-[13px] hover:bg-ink-50"
                    >
                      <span className="w-7 shrink-0 font-medium tabular-nums text-ink-900">{a.fdi}</span>
                      <span className="min-w-0 flex-1 truncate text-ink-700">{toothName(a.fdi, t)}</span>
                      <span className="shrink-0 tabular-nums text-ink-500">{a.total > 0 ? a.total : "—"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
