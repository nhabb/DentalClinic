"use client";

import {
  CalendarDays,
  CheckCircle2,
  CheckCheck,
  CreditCard,
  DoorOpen,
  LayoutDashboard,
  Lock,
  MessageCircle,
  Receipt,
  Users,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import { BrandMark } from "@/components/brand/BrandMark";

/* A drawing of the calendar, not a screenshot: every name and figure is
 * made up, so no clinic's real patients can ever reach a public page. */

const DAY_START = 9 * 60;
const DAY_MINUTES = 4 * 60; // 09:00 to 13:00
const HOURS = ["09:00", "10:00", "11:00", "12:00"];

type Status = "done" | "confirmed" | "pending";
type Block = { who: string; what: string; from: string; to: string; status: Status };

const STATUS_STYLE: Record<Status, string> = {
  done: "border-leaf-500 bg-leaf-50 text-leaf-800",
  confirmed: "border-brand-500 bg-brand-50 text-brand-800",
  pending: "border-brand-300 border-dashed bg-white text-ink-600",
};

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

function Appointment({ block }: { block: Block }) {
  const top = ((minutes(block.from) - DAY_START) / DAY_MINUTES) * 100;
  const height = ((minutes(block.to) - minutes(block.from)) / DAY_MINUTES) * 100;
  return (
    <div
      className={`absolute inset-x-1 overflow-hidden rounded-lg border border-s-[3px] px-2 py-1 ${STATUS_STYLE[block.status]}`}
      style={{ top: `${top}%`, height: `calc(${height}% - 4px)` }}
    >
      <p className="truncate text-[11px] font-semibold leading-tight">{block.who}</p>
      <p className="truncate text-[10px] leading-tight opacity-80">
        {block.what} · <span dir="ltr">{block.from}</span>
      </p>
    </div>
  );
}

function SidebarItem({ icon: Icon, label, active = false }: { icon: typeof Users; label: string; active?: boolean }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium ${
        active ? "bg-white text-brand-700 shadow-xs" : "text-ink-500"
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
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
        { who: m("p1"), what: m("p1What"), from: "09:00", to: "09:45", status: "done" },
        { who: m("p2"), what: m("p2What"), from: "10:30", to: "11:30", status: "confirmed" },
        { who: m("p6"), what: m("p6What"), from: "12:00", to: "12:30", status: "pending" },
      ],
    },
    {
      doctor: m("drLina"),
      blocks: [
        { who: m("p3"), what: m("p3What"), from: "09:30", to: "10:30", status: "done" },
        { who: m("p5"), what: m("p5What"), from: "11:00", to: "11:45", status: "confirmed" },
      ],
    },
    {
      doctor: m("drOmar"),
      hideOnPhone: true,
      blocks: [
        { who: m("p4"), what: m("p4What"), from: "09:15", to: "09:45", status: "done" },
        { who: m("p1"), what: m("p6What"), from: "11:30", to: "12:15", status: "confirmed" },
      ],
    },
  ];
  const nowTop = ((minutes("11:15") - DAY_START) / DAY_MINUTES) * 100;

  return (
    <div className="relative mx-auto max-w-5xl [transform-style:preserve-3d]">
      {/* Glass frame */}
      <div className="relative rounded-[1.4rem] border border-white/10 bg-white/[0.06] p-1.5 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.7)] backdrop-blur-sm">
        <div className="overflow-hidden rounded-[1.05rem] bg-white text-ink-900">
          {/* Title bar */}
          <div className="flex items-center gap-3 border-b border-ink-100 bg-ink-50 px-4 py-2.5" dir="ltr">
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-ink-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-ink-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-ink-300" />
            </div>
            <div className="mx-auto flex items-center gap-1.5 rounded-md bg-white px-3 py-1 text-[11px] text-ink-500 shadow-2xs">
              <Lock className="h-3 w-3" />
              {m("url")}
            </div>
            <div className="w-10" />
          </div>

          <div className="flex">
            {/* Sidebar */}
            <aside className="hidden w-44 shrink-0 flex-col gap-0.5 border-e border-ink-100 bg-ink-50/70 p-3 md:flex">
              <div className="mb-3 flex items-center gap-2 px-1" dir="ltr" lang="en">
                <BrandMark className="h-5 w-5" />
                <span className="font-display text-sm font-semibold">
                  Basma<span className="text-leaf-500">flow</span>
                </span>
              </div>
              <SidebarItem icon={LayoutDashboard} label={m("navDashboard")} />
              <SidebarItem icon={CalendarDays} label={m("navAppointments")} active />
              <SidebarItem icon={DoorOpen} label={m("navRooms")} />
              <SidebarItem icon={Users} label={m("navPatients")} />
              <SidebarItem icon={Receipt} label={m("navBilling")} />
              <SidebarItem icon={CreditCard} label={m("navPayments")} />
              <SidebarItem icon={MessageCircle} label={m("navReminders")} />
            </aside>

            {/* Calendar */}
            <div className="min-w-0 flex-1 p-3 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="truncate font-display text-sm font-semibold sm:text-base">{m("today")}</p>
                <div className="flex shrink-0 rounded-lg border border-ink-200 p-0.5 text-[11px] font-medium">
                  <span className="rounded-md bg-ink-900 px-2.5 py-1 text-white">{m("day")}</span>
                  <span className="px-2.5 py-1 text-ink-500">{m("week")}</span>
                  <span className="hidden px-2.5 py-1 text-ink-500 sm:inline">{m("month")}</span>
                </div>
              </div>

              <div className="flex">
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
                      <p className="mb-2 h-5 truncate text-[11px] font-semibold text-ink-600">{col.doctor}</p>
                      <div className="relative h-64 rounded-lg bg-[repeating-linear-gradient(to_bottom,var(--color-ink-50)_0,var(--color-ink-50)_1px,transparent_1px,transparent_25%)] sm:h-72">
                        {col.blocks.map((b) => (
                          <Appointment key={`${b.who}-${b.from}`} block={b} />
                        ))}
                        <div className="pointer-events-none absolute inset-x-0 h-px bg-leaf-500" style={{ top: `${nowTop}%` }}>
                          <span className="absolute -top-[3px] start-0 h-[7px] w-[7px] rounded-full bg-leaf-500" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating cards */}
      <div className="mk-float absolute -bottom-10 start-2 hidden w-72 [transform:translateZ(90px)] sm:block lg:-start-12">
        <div className="rounded-2xl border border-ink-100 bg-white p-4 text-ink-900 shadow-2xl">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-leaf-500 text-white">
              <FaWhatsapp className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight">{m("waTitle")}</p>
              <p className="text-[11px] text-ink-400" dir="ltr">18:00</p>
            </div>
          </div>
          <p className="rounded-xl rounded-ss-sm bg-leaf-50 p-3 text-[12.5px] leading-relaxed text-ink-700">{m("waMessage")}</p>
          <p className="mt-2 flex items-center justify-end gap-1 text-[11px] font-medium text-brand-500">
            <CheckCheck className="h-3.5 w-3.5" />
            {m("waRead")}
          </p>
        </div>
      </div>

      <div className="mk-float absolute -top-10 end-2 hidden w-60 [transform:translateZ(60px)] md:block lg:-end-12" style={{ animationDelay: "-2.5s" }}>
        <div className="rounded-2xl border border-ink-100 bg-white p-4 text-ink-900 shadow-2xl">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-leaf-700">
            <CheckCircle2 className="h-4 w-4" />
            {m("receiptTitle")}
          </div>
          <p className="mt-2 font-display text-3xl font-semibold tracking-tight" dir="ltr">$300.00</p>
          <p className="mt-1 text-[11px] font-medium text-ink-400" dir="ltr">RT26-00031</p>
          <p className="mt-3 inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700">{m("receiptApplied")}</p>
        </div>
      </div>
    </div>
  );
}
