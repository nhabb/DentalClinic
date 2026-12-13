"use client";

import { Check, CheckCheck, Paperclip } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/* Small drawings of parts of the product, for the home page's visit and the
 * feature pages. They tell one made-up story (Maya Haddad's root canal on
 * tooth 36 with Dr. Karim Nasser), and follow the real screens: the status
 * colours, the document numbers (IV, RT), the reminder's default wording.
 * Words come from marketing.visual.*, marketing.mock.* and marketing.region.*.
 * Each fills the box it is given; the text beside it says what it shows. */

function useWords() {
  const { t, language } = useTranslation();
  return {
    v: (key: string) => t(`marketing.visual.${key}`),
    m: (key: string) => t(`marketing.mock.${key}`),
    t,
    language,
  };
}

const frame = "relative h-full w-full overflow-hidden rounded-lg border border-ink-200 bg-white";

/** A week of appointments, with one being moved to a free time. */
export function CalendarVisual() {
  const { m } = useWords();
  const blocks: [number, number, number, string][] = [
    // day, top %, height %, status colours (lib/appointments/calendar.ts)
    [0, 8, 22, "bg-leaf-50 border-leaf-500"],
    [0, 40, 18, "bg-leaf-50 border-leaf-500"],
    [1, 20, 30, "bg-brand-50 border-brand-500"],
    [1, 62, 18, "bg-brand-50 border-brand-500"],
    [2, 6, 16, "bg-brand-50 border-brand-500"],
    [2, 30, 24, "bg-honey-50 border-honey-500"],
    [3, 14, 26, "bg-brand-50 border-brand-500"],
    [3, 52, 22, "bg-honey-50 border-honey-500"],
    [4, 36, 28, "bg-brand-50 border-brand-500"],
  ];
  return (
    <div aria-hidden className={`${frame} p-4`}>
      <div className="mb-2 flex items-center justify-between text-[10px] font-medium text-ink-500">
        <span className="rounded border border-ink-200 px-2 py-0.5">{m("week")}</span>
        <span dir="ltr">09:00 – 17:00</span>
      </div>
      <div className="grid h-[calc(100%-1.75rem)] grid-cols-5 gap-1.5">
        {[0, 1, 2, 3, 4].map((d) => (
          <div key={d} className="relative rounded border border-ink-100 bg-ink-50">
            {blocks
              .filter(([day]) => day === d)
              .map(([, top, height, style], i) => (
                <div key={i} className={`absolute inset-x-1 rounded-sm border-s-2 ${style}`} style={{ top: `${top}%`, height: `${height}%` }} />
              ))}
          </div>
        ))}
      </div>
      {/* The appointment being dragged to Thursday, and where it lands. */}
      <div className="absolute end-[23%] top-[62%] h-[16%] w-[16%] rounded-sm border border-dashed border-brand-500" />
      <div className="absolute end-[25%] top-[56%] w-[17%] rounded-sm border-s-2 border-brand-600 bg-brand-600 px-1.5 py-1 text-[9px] font-semibold text-white shadow-md">
        {m("p1")}
      </div>
    </div>
  );
}

/** The day-before reminder as Maya sees it: from the clinic's own number, in the language on her file. */
export function WhatsAppVisual() {
  const { m, v, t, language } = useWords();
  // Reminders are written in Arabic and English; the French page shows the English one.
  const arabic = language === "ar";
  return (
    <div aria-hidden className={`${frame} flex flex-col bg-ink-50`}>
      <div className="flex items-center gap-2.5 border-b border-ink-200 bg-white px-4 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-leaf-600 text-[11px] font-semibold text-white">
          {m("clinic").charAt(0)}
        </span>
        <p className="text-[12px] font-semibold text-ink-900">{m("clinic")}</p>
      </div>
      <div className="flex flex-1 items-end p-4">
        <div
          lang={arabic ? "ar" : "en"}
          dir={arabic ? "rtl" : "ltr"}
          className="max-w-[92%] rounded-lg rounded-ss-none bg-white px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-800 shadow-xs ring-1 ring-ink-200"
        >
          {t(arabic ? "marketing.region.sampleAr" : "marketing.region.sampleEn")}
          <span className="mt-1 flex items-center justify-end gap-1 text-[10px] text-ink-500" dir="ltr">
            18:00
            <CheckCheck className="h-3.5 w-3.5 text-brand-500" />
          </span>
        </div>
      </div>
      <p className="border-t border-ink-200 bg-white px-4 py-2 text-[10px] text-ink-500">{v("waStatus")}</p>
    </div>
  );
}

/** The lower teeth, 48 to 38: tooth 36 has its root canal done and a crown planned; 46 is missing. */
export function ChartVisual() {
  const { v, m } = useWords();
  const lower = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
  const style = (n: number) =>
    n === 36 ? "bg-leaf-100 border-leaf-500" : n === 46 ? "border-dashed border-ink-300 bg-transparent" : "bg-white border-ink-300";
  const lines = [
    { what: m("rootCanal"), state: v("done"), tone: "bg-leaf-50 text-leaf-800 ring-leaf-200" },
    { what: v("crown"), state: v("planned"), tone: "bg-brand-50 text-brand-800 ring-brand-200" },
  ];
  return (
    <div aria-hidden className={`${frame} flex flex-col justify-center gap-5 p-5`}>
      <div className="grid grid-cols-16 gap-1" dir="ltr">
        {lower.map((n) => (
          <div key={n} className="flex flex-col items-center gap-1">
            <div className={`h-8 w-full rounded-b-[9px] rounded-t-sm border ${style(n)} ${n === 36 ? "ring-2 ring-brand-300 ring-offset-1" : ""}`} />
            <span className={`text-[8.5px] tabular-nums ${n === 36 ? "font-bold text-ink-900" : "text-ink-400"}`}>{n}</span>
          </div>
        ))}
      </div>
      <div className="divide-y divide-ink-100 rounded-md border border-ink-200 text-[11px]">
        {lines.map((l) => (
          <p key={l.what} className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="text-ink-800">
              <span className="font-semibold tabular-nums">36</span> · {l.what}
            </span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${l.tone}`}>{l.state}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** Invoice IV26-00017, paid by receipt RT26-00031: $250 applied, $50 kept prepaid. */
export function BillingVisual() {
  const { v, m } = useWords();
  return (
    <div aria-hidden className={`${frame} flex flex-col justify-center gap-3 bg-ink-50 p-4`}>
      <div className="rounded-md border border-ink-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-semibold text-ink-900">
            {v("invoice")} <span dir="ltr">IV26-00017</span>
          </p>
          <span className="inline-flex items-center gap-1 rounded bg-leaf-50 px-1.5 py-0.5 text-[10px] font-semibold text-leaf-800 ring-1 ring-leaf-200">
            <Check className="h-3 w-3" /> {v("paid")}
          </span>
        </div>
        <div className="mt-2.5 space-y-1 text-[11px] text-ink-600">
          <p className="flex justify-between gap-2">
            <span>
              {m("rootCanal")} · <span className="tabular-nums">36</span>
            </span>
            <span dir="ltr" className="tabular-nums">$250.00</span>
          </p>
          <p className="flex justify-between gap-2 border-t border-ink-100 pt-1 font-semibold text-ink-900">
            <span>{v("total")}</span>
            <span dir="ltr" className="tabular-nums">$250.00</span>
          </p>
        </div>
      </div>
      <div className="rounded-md border border-ink-200 bg-white p-3.5 text-[11px]">
        <p className="flex justify-between gap-2 font-semibold text-ink-900">
          <span>
            {v("receipt")} <span dir="ltr">RT26-00031</span> · {v("cash")}
          </span>
          <span dir="ltr" className="tabular-nums">$300.00</span>
        </p>
        <p className="mt-1.5 flex justify-between gap-2 text-ink-600">
          <span>
            {v("applied")} <span dir="ltr">IV26-00017</span>
          </span>
          <span dir="ltr" className="tabular-nums">$250.00</span>
        </p>
        <p className="mt-1 flex justify-between gap-2 text-brand-700">
          <span>{v("prepaid")}</span>
          <span dir="ltr" className="tabular-nums">$50.00</span>
        </p>
      </div>
    </div>
  );
}

/** The rooms board: Maya in Room 1 with Dr. Karim; someone waiting long enough to turn amber. */
export function RoomsVisual() {
  const { v, m } = useWords();
  const cols = [
    { title: v("waiting"), card: { name: m("p6"), who: "", time: "17", long: true } },
    { title: v("room1"), card: { name: m("p1"), who: m("drKarim"), time: "12", long: false } },
    { title: v("room2"), card: { name: m("p5"), who: m("drLina"), time: "4", long: false } },
  ];
  return (
    <div aria-hidden className={`${frame} grid grid-cols-3 gap-2 bg-ink-50 p-3`}>
      {cols.map((c) => (
        <div key={c.title} className="flex flex-col gap-1.5 rounded-md border border-ink-200 bg-white p-2">
          <p className="truncate text-[10px] font-semibold text-ink-600">{c.title}</p>
          <div className="rounded border border-ink-200 p-2">
            <p className="truncate text-[10.5px] font-semibold text-ink-900">{c.card.name}</p>
            {c.card.who && <p className="truncate text-[9.5px] text-ink-500">{c.card.who}</p>}
            <p className={`mt-1 inline-block rounded px-1 text-[9.5px] tabular-nums ${c.card.long ? "bg-honey-50 text-honey-800" : "bg-ink-50 text-ink-600"}`}>
              {c.card.time} {v("min")}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Maya's crown on its way through the lab: ordered, at the lab, back, fitted. */
export function LabVisual() {
  const { v } = useWords();
  const steps = ["labOrdered", "labAtLab", "labBack", "labFitted"];
  const reached = 1;
  return (
    <div aria-hidden className={`${frame} flex flex-col justify-center gap-5 p-5`}>
      <div className="flex items-center justify-between gap-2 rounded-md border border-ink-200 p-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-ink-900">{v("labCase")}</p>
          <p className="text-[10px] text-ink-500">{v("labDue")}</p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded bg-ink-50 px-1.5 py-0.5 text-[10px] text-ink-600" dir="ltr">
          <Paperclip className="h-3 w-3" /> scan.stl
        </span>
      </div>
      <ol className="flex items-start">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col items-center gap-1.5 text-center">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold ${
                i < reached ? "bg-leaf-600 text-white" : i === reached ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-500"
              }`}
            >
              {i < reached ? <Check className="h-3 w-3" /> : i + 1}
            </span>
            <span className={`text-[9.5px] font-medium ${i <= reached ? "text-ink-800" : "text-ink-400"}`}>{v(s)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
