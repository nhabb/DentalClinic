"use client";

import { Plus } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { BrandMark } from "@/components/brand/BrandMark";

/* A drawing of the appointments page, not a screenshot: every name and
 * figure is made up, so no clinic's real patients can reach a public page.
 * It follows the real screen: the sidebar's entries and order, the Day view
 * with a column per dentist, the status colours of lib/appointments/calendar.ts
 * and the red line at the time now. */

const DAY_START = 9 * 60;
const DAY_MINUTES = 4 * 60; // 09:00 to 13:00
const HOURS = ["09:00", "10:00", "11:00", "12:00"];
const NOW = "11:15";

type Status = "toConfirm" | "confirmed" | "done";
type Block = { who: string; what: string; from: string; to: string; status: Status };

/** The calendar's own colours for each status. */
const STATUS_STYLE: Record<Status, { block: string; dot: string }> = {
  toConfirm: { block: "bg-honey-50 border-honey-500 text-honey-900", dot: "bg-honey-500" },
  confirmed: { block: "bg-brand-50 border-brand-500 text-brand-900", dot: "bg-brand-500" },
  done: { block: "bg-leaf-50 border-leaf-500 text-leaf-900", dot: "bg-leaf-500" },
};

/** The sidebar of the staff app, in its order (components/ui/AdminSidebar.tsx). */
const SIDEBAR = ["dashboard", "appointments", "rooms", "inventory", "patients", "money", "expenses", "reminders"];

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const topOf = (hhmm: string) => ((minutes(hhmm) - DAY_START) / DAY_MINUTES) * 100;

function Appointment({ block }: { block: Block }) {
  const height = ((minutes(block.to) - minutes(block.from)) / DAY_MINUTES) * 100;
  return (
    <div
      className={`absolute inset-x-1 overflow-hidden rounded-md border border-s-[3px] px-2 py-1 ${STATUS_STYLE[block.status].block}`}
      style={{ top: `${topOf(block.from)}%`, height: `calc(${height}% - 4px)` }}
    >
      <p className="truncate text-[11px] font-semibold leading-tight">{block.who}</p>
      <p className="truncate text-[10px] leading-tight opacity-80">
        {block.what} · <span dir="ltr">{block.from}</span>
      </p>
    </div>
  );
}

export function ProductMockup() {
  const { t } = useTranslation();
  const m = (key: string) => t(`marketing.mock.${key}`);

  const columns: { doctor: string; blocks: Block[]; hideOnPhone?: boolean }[] = [
    {
      doctor: m("drKarim"),
      blocks: [
        { who: m("p2"), what: m("cleaning"), from: "09:00", to: "09:45", status: "done" },
        { who: m("p1"), what: m("rootCanal"), from: "10:30", to: "11:30", status: "confirmed" },
        { who: m("p6"), what: m("checkUp"), from: "12:00", to: "12:30", status: "toConfirm" },
      ],
    },
    {
      doctor: m("drLina"),
      blocks: [
        { who: m("p3"), what: m("crownFitting"), from: "09:30", to: "10:30", status: "done" },
        { who: m("p5"), what: m("filling"), from: "11:00", to: "11:45", status: "confirmed" },
      ],
    },
    {
      doctor: m("drRami"),
      hideOnPhone: true,
      blocks: [
        { who: m("p4"), what: m("consultation"), from: "09:15", to: "09:45", status: "done" },
        { who: m("p7"), what: m("filling"), from: "11:30", to: "12:15", status: "confirmed" },
      ],
    },
  ];

  return (
    <div role="img" aria-label={m("alt")} className="overflow-hidden rounded-xl border border-ink-200 bg-white text-ink-900 shadow-sm">
      <div className="flex">
        {/* Sidebar */}
        <div className="hidden w-48 shrink-0 flex-col gap-0.5 border-e border-ink-200 bg-ink-50 p-3 md:flex">
          <div className="mb-4 flex items-center gap-2 px-1.5 pt-1" dir="ltr" lang="en">
            <BrandMark className="h-6 w-6" />
            <span className="font-display text-[15px] font-semibold tracking-tight">
              Basma<span className="text-leaf-500">flow</span>
            </span>
          </div>
          {SIDEBAR.map((key) => (
            <div
              key={key}
              className={`truncate rounded-md px-2.5 py-1.5 text-[12px] font-medium ${
                key === "appointments" ? "bg-white text-brand-700 ring-1 ring-ink-200" : "text-ink-600"
              }`}
            >
              {t(`nav.${key}`)}
            </div>
          ))}
        </div>

        {/* The appointments page, Day view */}
        <div className="min-w-0 flex-1 p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-ink-950">{t("nav.appointments")}</p>
              <p className="text-[12px] text-ink-500">{m("today")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <div className="flex rounded-md border border-ink-200 p-0.5 text-[11px] font-medium">
                <span className="rounded bg-ink-900 px-2.5 py-1 text-white">{m("day")}</span>
                <span className="px-2.5 py-1 text-ink-500">{m("week")}</span>
                <span className="hidden px-2.5 py-1 text-ink-500 sm:inline">{m("month")}</span>
              </div>
              <span className="hidden items-center gap-1 rounded-md bg-brand-600 px-2.5 py-1.5 text-[11px] font-semibold text-white sm:inline-flex">
                <Plus className="h-3 w-3" aria-hidden />
                {m("newAppointment")}
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-600">
            {(["toConfirm", "confirmed", "done"] as const).map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${STATUS_STYLE[s].dot}`} />
                {m(s)}
              </span>
            ))}
          </div>

          <div className="mt-4 flex">
            <div className="w-11 shrink-0 pt-7" dir="ltr">
              {HOURS.map((h) => (
                <div key={h} className="h-16 text-[10px] text-ink-400 sm:h-[4.5rem]">
                  {h}
                </div>
              ))}
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-3">
              {columns.map((col) => (
                <div key={col.doctor} className={`min-w-0 ${col.hideOnPhone ? "hidden sm:block" : ""}`}>
                  <p className="mb-2 h-5 truncate text-[11px] font-semibold text-ink-700">{col.doctor}</p>
                  <div className="relative h-64 border-t border-ink-200 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(25%-1px),var(--color-ink-100)_calc(25%-1px),var(--color-ink-100)_25%)] sm:h-72">
                    {col.blocks.map((b) => (
                      <Appointment key={`${b.who}-${b.from}`} block={b} />
                    ))}
                    <div className="pointer-events-none absolute inset-x-0 border-t-2 border-brick-500" style={{ top: `${topOf(NOW)}%` }}>
                      <span className="absolute -start-1 -top-[5px] h-2 w-2 rounded-full bg-brick-500" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
