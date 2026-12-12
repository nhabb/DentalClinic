"use client";

import { Bot, Check, CheckCheck, Paperclip, Sparkles } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";

/* Small drawings of each part of the product for the feature cards. Made-up
 * data only; words come from marketing.features.v* and marketing.mock.*. */

function useWords() {
  const { t } = useTranslation();
  return {
    v: (key: string) => t(`marketing.features.${key}`),
    m: (key: string) => t(`marketing.mock.${key}`),
  };
}

const frame = "relative h-full w-full overflow-hidden rounded-2xl bg-gradient-to-b from-ink-50 to-white ring-1 ring-ink-100";

export function CalendarVisual() {
  const { m } = useWords();
  const days = [0, 1, 2, 3, 4];
  const blocks: [number, number, number, string][] = [
    // day, top %, height %, style
    [0, 8, 22, "bg-brand-100 border-brand-400"],
    [0, 40, 18, "bg-leaf-100 border-leaf-400"],
    [1, 20, 30, "bg-brand-500 border-brand-600"],
    [1, 62, 18, "bg-brand-100 border-brand-400"],
    [2, 6, 16, "bg-leaf-100 border-leaf-400"],
    [2, 30, 24, "bg-brand-100 border-brand-400"],
    [3, 14, 26, "bg-leaf-100 border-leaf-400"],
    [3, 52, 22, "bg-brand-100 border-brand-400"],
    [4, 36, 28, "bg-brand-100 border-brand-400"],
  ];
  return (
    <div className={`${frame} p-4`}>
      <div className="mb-2 flex items-center justify-between text-[10px] font-medium text-ink-400">
        <span className="rounded-md bg-white px-2 py-0.5 shadow-2xs">{m("week")}</span>
        <span dir="ltr">09:00 – 17:00</span>
      </div>
      <div className="grid h-[calc(100%-1.5rem)] grid-cols-5 gap-1.5">
        {days.map((d) => (
          <div key={d} className="relative rounded-lg bg-white ring-1 ring-ink-100">
            {blocks
              .filter(([day]) => day === d)
              .map(([, top, height, style], i) => (
                <div
                  key={i}
                  className={`absolute inset-x-1 rounded-md border-s-2 ${style}`}
                  style={{ top: `${top}%`, height: `${height}%` }}
                />
              ))}
          </div>
        ))}
      </div>
      {/* The appointment being dragged */}
      <div className="absolute end-[22%] top-[38%] w-[18%] rotate-3 rounded-md border-s-2 border-brand-600 bg-brand-500 px-1.5 py-1 text-[9px] font-semibold text-white shadow-lg">
        {m("p2")}
      </div>
    </div>
  );
}

export function WhatsAppVisual() {
  const { m } = useWords();
  return (
    <div className={`${frame} flex flex-col justify-end gap-2 bg-[radial-gradient(circle_at_20%_20%,var(--color-leaf-50),transparent_60%)] p-4`}>
      <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-500">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-leaf-500 text-white">
          <FaWhatsapp className="h-3.5 w-3.5" />
        </span>
        Basmaflow
      </div>
      <p className="max-w-[90%] rounded-xl rounded-ss-sm bg-white p-2.5 text-[11.5px] leading-relaxed text-ink-700 shadow-sm ring-1 ring-ink-100">
        {m("waMessage")}
      </p>
      <p className="ms-auto rounded-xl rounded-se-sm bg-leaf-500 px-3 py-1.5 text-[12px] font-semibold text-white shadow-sm">1 ✓</p>
      <p className="flex items-center justify-end gap-1 text-[10px] font-medium text-brand-500">
        <CheckCheck className="h-3 w-3" /> {m("waRead")}
      </p>
    </div>
  );
}

export function ChartVisual() {
  const { v } = useWords();
  // planned (outline), done (teal), invoiced (blue), paid (deep blue), missing
  const teeth = ["", "planned", "", "done", "", "", "invoiced", "", "paid", "missing", "", "done", "", "", "planned", ""];
  const toothStyle: Record<string, string> = {
    "": "bg-white ring-1 ring-ink-200",
    planned: "bg-white border-2 border-dashed border-brand-400",
    done: "bg-leaf-100 ring-1 ring-leaf-400",
    invoiced: "bg-brand-100 ring-1 ring-brand-400",
    paid: "bg-brand-500 ring-1 ring-brand-600",
    missing: "bg-ink-100 ring-1 ring-ink-200 opacity-40",
  };
  const chain = [
    { key: "vPlanned", dot: "border-2 border-dashed border-brand-400" },
    { key: "vDone", dot: "bg-leaf-400" },
    { key: "vInvoiced", dot: "bg-brand-300" },
    { key: "vPaid", dot: "bg-brand-600" },
  ];
  return (
    <div className={`${frame} flex flex-col justify-center gap-5 p-5`}>
      <div className="grid grid-cols-8 gap-1.5" dir="ltr">
        {teeth.map((s, i) => (
          <div
            key={i}
            className={`h-9 ${i < 8 ? "rounded-b-[10px] rounded-t-md" : "rounded-b-md rounded-t-[10px]"} ${toothStyle[s]}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-medium text-ink-600">
        {chain.map((c, i) => (
          <span key={c.key} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
            {v(c.key)}
            {i < chain.length - 1 && <span className="text-ink-300 rtl:rotate-180">→</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

export function BillingVisual() {
  const { v } = useWords();
  return (
    <div className={`${frame} flex flex-col justify-center p-5`}>
      <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-ink-100">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-semibold text-ink-800">{v("vInvoice")}</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-leaf-50 px-2 py-0.5 text-[10px] font-semibold text-leaf-700 ring-1 ring-leaf-200">
            <Check className="h-3 w-3" /> {v("vPaid")}
          </span>
        </div>
        <div className="mt-3 space-y-1.5 text-[11px] text-ink-500">
          <p className="flex justify-between gap-2">
            <span>{v("vLine1")}</span>
            <span dir="ltr">$250.00</span>
          </p>
          <p className="flex justify-between gap-2">
            <span>{v("vLine2")}</span>
            <span dir="ltr">$400.00</span>
          </p>
          <p className="flex justify-between gap-2 border-t border-ink-100 pt-1.5 font-semibold text-ink-800">
            <span>{v("vTotal")}</span>
            <span dir="ltr">$650.00</span>
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px]">
        <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-ink-100">
          <p className="text-ink-400">{v("vReceived")}</p>
          <p className="font-semibold text-ink-800" dir="ltr">$850.00</p>
        </div>
        <div className="rounded-lg bg-brand-50 px-3 py-2 ring-1 ring-brand-100">
          <p className="text-brand-600">{v("vPrepaid")}</p>
          <p className="font-semibold text-brand-800" dir="ltr">$200.00</p>
        </div>
      </div>
    </div>
  );
}

export function RoomsVisual() {
  const { v, m } = useWords();
  const cols = [
    { title: v("vWaiting"), cards: [{ name: m("p6"), tone: "bg-white" }], timer: "9" },
    { title: v("vRoom1"), cards: [{ name: m("p2"), tone: "bg-brand-50 ring-brand-200" }], timer: "12" },
    { title: v("vRoom2"), cards: [{ name: m("p5"), tone: "bg-leaf-50 ring-leaf-200" }], timer: "4" },
  ];
  return (
    <div className={`${frame} grid grid-cols-3 gap-2 p-3`}>
      {cols.map((c) => (
        <div key={c.title} className="flex flex-col gap-1.5 rounded-xl bg-white/70 p-2 ring-1 ring-ink-100">
          <p className="truncate text-[10px] font-semibold text-ink-500">{c.title}</p>
          {c.cards.map((card) => (
            <div key={card.name} className={`rounded-lg p-2 ring-1 ring-ink-100 ${card.tone}`}>
              <p className="truncate text-[10px] font-semibold text-ink-800">{card.name}</p>
              <p className="text-[9px] text-ink-400">
                {c.timer} {m("min")}
              </p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function LabVisual() {
  const { v } = useWords();
  const steps = ["vLabOrdered", "vLabSent", "vLabBack", "vLabFitted"];
  const reached = 2;
  return (
    <div className={`${frame} flex flex-col justify-center gap-4 p-5`}>
      <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-sm ring-1 ring-ink-100">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-ink-800">{v("vLabCase")}</p>
          <p className="text-[10px] text-ink-400">{v("vLabDue")}</p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-ink-50 px-2 py-0.5 text-[10px] text-ink-500" dir="ltr">
          <Paperclip className="h-3 w-3" /> scan.stl
        </span>
      </div>
      <ol className="flex items-center">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col items-center gap-1.5 text-center">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold ${
                i < reached ? "bg-leaf-500 text-white" : i === reached ? "bg-brand-500 text-white ring-4 ring-brand-100" : "bg-ink-100 text-ink-400"
              }`}
            >
              {i < reached ? <Check className="h-3 w-3" /> : i + 1}
            </span>
            <span className={`text-[9.5px] font-medium ${i <= reached ? "text-ink-700" : "text-ink-400"}`}>{v(s)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function AiVisual() {
  const { v } = useWords();
  return (
    <div className={`${frame} flex flex-col justify-center gap-2.5 p-4`}>
      <p className="ms-auto max-w-[85%] rounded-xl rounded-se-sm bg-ink-900 px-3 py-2 text-[11.5px] text-white">{v("vAiQuestion")}</p>
      <div className="flex max-w-[92%] items-start gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-leaf-400 text-white">
          <Bot className="h-3.5 w-3.5" />
        </span>
        <p className="rounded-xl rounded-ss-sm bg-white px-3 py-2 text-[11.5px] leading-relaxed text-ink-700 shadow-sm ring-1 ring-ink-100">
          {v("vAiAnswer")}
        </p>
      </div>
      <span className="ms-8 inline-flex w-fit items-center gap-1 text-[10px] font-medium text-leaf-600">
        <Sparkles className="h-3 w-3" /> Basmaflow AI
      </span>
    </div>
  );
}
