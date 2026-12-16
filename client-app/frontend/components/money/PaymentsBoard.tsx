"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FaCashRegister,
  FaFileInvoiceDollar,
  FaMoneyBillWave,
  FaPiggyBank,
  FaPrint,
  FaReceipt,
  FaRegClock,
  FaUndo,
  FaWallet,
} from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { formatDateBeirut } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListGap } from "@/components/ui/ListGap";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { StatsCard } from "@/components/ui/StatsCard";
import { Avatar } from "@/components/ui/Avatar";
import { MONEY_KEY, RECEIPT_STATUS_KEY, methodWord } from "@/components/billing/money-words";
import { money, clinicToday } from "@/components/billing/quote-doc";
import {
  ReceivePaymentModal,
  type PayingPatient,
  type ReceiveOutcome,
} from "@/components/billing/ReceivePaymentModal";
import {
  RefundPrepaidModal,
  type RefundablePatient,
} from "@/components/billing/RefundPrepaidModal";
import {
  normalizeReceipt,
  printReceipt,
  RECEIPT_STATUS_TONE,
  type ReceiptRow,
} from "@/components/billing/receipt-doc";
import { PatientPicker } from "@/components/appointments/PatientPicker";
import { ShowMore } from "@/components/ui/ShowMore";
import { useDebounced, usePagedList } from "@/lib/api/paged";

/*
 * Payments: money in, money back, and who still owes.
 *
 * Billing is where a bill is made; this is where money is received. The desk
 * records what happened — a patient paid this much, this way — and the
 * bookkeeping follows: the money goes on their unpaid bills oldest first and
 * whatever is left stays prepaid for the next bill. So one dialog covers a
 * bill paid in full, an instalment, a prepayment and a late payment, and
 * there is no second act to learn.
 *
 * Three lists, each the answer to one question the desk asks: who owes money
 * (Owed, longest overdue first), what came in (Received: receipts RT and
 * refunds RF of the window, what the drawer is counted against), and who is
 * holding prepaid money (Prepaid: the patients who stopped coming, or paid
 * ahead, with money still on their account).
 *
 * `ReceivePaymentModal` is the only payment form in the clinic, whether it is
 * reached from here, from a bill, or from a patient's money file.
 */

type Owed = {
  id: number;
  invoice_number: string;
  patient_id: number;
  patient_name: string;
  total_amount: number;
  amount_paid: number;
  remaining: number;
  status: string;
  due_date: string;
  days_overdue: number;
};

type Prepaid = {
  patient_id: number;
  patient_name: string;
  prepaid: number;
  receipts: number;
  since: string;
};

type ByMethod = { method: string; payments: number; refunds: number; net: number; count: number };

const num = (v: unknown) => Number(v ?? 0);

/** The receipt filters the desk asks for (the API applies them); "refunds" lists RF rows. Values are i18n keys. */
const RECEIPT_FILTERS = {
  all: "common.all",
  open: MONEY_KEY.prepaid,
  used: MONEY_KEY.applied,
  refunds: "monPayments.filterRefunds",
} as const;
type ReceiptFilter = keyof typeof RECEIPT_FILTERS;

/**
 * The windows a desk actually asks for. "Today" is the clinic's day. Values
 * are the label's i18n key; the sentences that name a window are under
 * `monPayments.receivedIn`, `.nothingWasReceived` and `.nothingReceived`.
 */
const WINDOWS = {
  today: "common.today",
  week: "monPayments.windowWeek",
  month: "monPayments.windowMonth",
  all: "monPayments.windowAll",
} as const;
type WindowId = keyof typeof WINDOWS;

function windowRange(id: WindowId): { from?: string; to?: string } {
  const today = clinicToday();
  if (id === "all") return {};
  if (id === "today") return { from: today, to: today };
  if (id === "week") {
    const from = new Date(`${today}T12:00:00.000Z`);
    from.setUTCDate(from.getUTCDate() - 6);
    return { from: from.toISOString().slice(0, 10), to: today };
  }
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

/** Which list: who owes (owed), what came in (taken), who holds prepaid money. */
export type PaymentsView = "owed" | "taken" | "prepaid";

/** The three money lists of the clinic, one at a time; Money's menu picks which. */
export function PaymentsBoard({ view, heading }: { view: PaymentsView; heading?: ReactNode }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { can } = usePermissions();
  const canTake = can("billing:create");
  const canRefund = can("billing:edit");

  const [isLoading, setIsLoading] = useState(true);
  const [receiptFilter, setReceiptFilter] = useState<ReceiptFilter>("all");
  const [window_, setWindow] = useState<WindowId>("today");
  const [search, setSearch] = useState("");

  const [byMethod, setByMethod] = useState<ByMethod[]>([]);
  const [takenNet, setTakenNet] = useState(0);
  /** Clinic-wide unpaid, overdue and prepaid, from the server’s one definition. */
  const [totalOwed, setTotalOwed] = useState(0);
  const [overdueOwed, setOverdueOwed] = useState(0);
  const [prepaidHeld, setPrepaidHeld] = useState(0);

  /** The two acts: money in (for one bill, or for whatever they owe), money back. */
  const [receiving, setReceiving] = useState<{ patient: PayingPatient; invoiceId: number | null } | null>(null);
  const [refunding, setRefunding] = useState<RefundablePatient | null>(null);

  /** Picking whose money it is, when no bill was named. */
  const [picking, setPicking] = useState(false);

  const [moneyMoved, setMoneyMoved] = useState(0);

  const range = windowRange(window_);

  // The registers page ten at a time; the API searches, filters and counts.
  const q = useDebounced(search.trim());
  const owedList = usePagedList<Owed, { all: number }>({
    path: "/api/billing/outstanding",
    params: { search: q },
    map: (r: Record<string, unknown>) =>
      ({
        ...(r as object),
        id: Number(r.id),
        patient_id: Number(r.patient_id),
        total_amount: num(r.total_amount),
        amount_paid: num(r.amount_paid),
        remaining: num(r.remaining),
        days_overdue: Number(r.days_overdue ?? 0),
      }) as Owed,
    withCounts: true,
  });
  const takenList = usePagedList<ReceiptRow, Record<ReceiptFilter, number>>({
    path: "/api/billing/receipts",
    params: { search: q, filter: receiptFilter, from: range.from, to: range.to },
    map: normalizeReceipt,
    withCounts: true,
  });
  const prepaidList = usePagedList<Prepaid, { all: number }>({
    path: "/api/billing/prepaid",
    params: { search: q },
    map: (r: Record<string, unknown>) => ({
      patient_id: Number(r.patient_id),
      patient_name: String(r.patient_name ?? ""),
      prepaid: num(r.prepaid),
      receipts: Number(r.receipts ?? 0),
      since: String(r.since ?? ""),
    }),
    withCounts: true,
  });
  const owed = owedList.rows;
  const taken = takenList.rows;
  const prepaid = prepaidList.rows;

  const load = useCallback(async () => {
    const summaryQ = new URLSearchParams();
    if (range.from) summaryQ.set("from", range.from);
    if (range.to) summaryQ.set("to", range.to);

    try {
      const [sRes, kRes] = await Promise.all([
        apiFetch(`/api/billing/summary?${summaryQ}`),
        apiFetch("/api/billing/kpis"),
      ]);
      if (sRes.ok) {
        const s = await sRes.json();
        // The headline and the split come from the server together, so the
        // parts always add up to the whole on screen.
        setTakenNet(num(s.total_income));
        setByMethod(Array.isArray(s.by_method) ? s.by_method : []);
      }
      if (kRes.ok) {
        const all = (await kRes.json())?.all_time ?? {};
        setTotalOwed(num(all.total_outstanding));
        setOverdueOwed(num(all.total_overdue));
        setPrepaidHeld(num(all.total_credit_held));
      }
    } catch {
      toast.error(t("monPayments.serverDown"));
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [window_]);

  useEffect(() => {
    void load();
  }, [load, moneyMoved]);

  // Money moved: the registers ask again too (the first load is the hooks' own).
  useEffect(() => {
    if (moneyMoved === 0) return;
    void owedList.reload();
    void takenList.reload();
    void prepaidList.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moneyMoved]);

  const refresh = () => setMoneyMoved((n) => n + 1);

  /** The toast after money came in: the receipt, where it went, what stayed. */
  const sayReceived = (who: string, o: ReceiveOutcome) => {
    const went = o.applied.map((a) => `${a.invoice_number} $${money(a.amount)}`);
    const parts = [
      t("monCommon.receivedFrom")
        .replace("{number}", o.receipt.document_number)
        .replace("{amount}", `$${money(o.receipt.amount)}`)
        .replace("{name}", who),
      went.length > 0 ? t("monCommon.receivedPaid").replace("{list}", went.join(", ")) : "",
      o.prepaid > 0 ? t("monCommon.receivedStaysPrepaid").replace("{amount}", `$${money(o.prepaid)}`) : "",
    ].filter(Boolean);
    toast.success(parts.join(" "));
  };

  /** A row opens the patient's money page: plan, bills, payments, history. */
  const openFile = (id: number) => router.push(`/admin/billing/patient/${id}?section=payments`);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">{heading}</div>
        {canTake && (
          <Button
            onClick={() => setPicking(true)}
          >
            <FaCashRegister /> {t(MONEY_KEY.receivePayment)}
          </Button>
        )}
      </div>
          {isLoading ? (
            <LoadingSpinner />
          ) : (
            <>
              <p className="mb-2 text-xs font-medium text-ink-500">
                {t(MONEY_KEY.acrossTheClinic)}
              </p>
              <div className="mb-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatsCard
                  icon={FaCashRegister}
                  iconBgClass="bg-green-100"
                  iconColorClass="text-green-600"
                  value={`$${money(takenNet)}`}
                  label={t(`monPayments.receivedIn.${window_}`)}
                />
                <StatsCard
                  icon={FaWallet}
                  iconBgClass="bg-yellow-100"
                  iconColorClass="text-yellow-600"
                  value={`$${money(totalOwed)}`}
                  label={t(MONEY_KEY.unpaid)}
                />
                <StatsCard
                  icon={FaRegClock}
                  iconBgClass="bg-red-100"
                  iconColorClass="text-red-600"
                  value={`$${money(overdueOwed)}`}
                  label={t("monPayments.overdue")}
                />
                <StatsCard
                  icon={FaPiggyBank}
                  iconBgClass="bg-blue-100"
                  iconColorClass="text-blue-600"
                  value={`$${money(prepaidHeld)}`}
                  label={t("monPayments.prepaidHeld")}
                />
              </div>

              {/* What the drawer should hold, split the way it was taken. The
                  parts come from the same server figure as the headline, so
                  they add up to it. */}
              <p className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
                {byMethod.length === 0 ? (
                  <span>{t(`monPayments.nothingWasReceived.${window_}`)}</span>
                ) : (
                  byMethod.map((m) => (
                    <span key={m.method} className="capitalize">
                      {methodWord(t, m.method)}{" "}
                      <strong className="tabular-nums text-ink-800">${money(m.net)}</strong>
                      {m.refunds > 0 && (
                        <span className="text-brick-700">
                          {" "}
                          ({t("monPaySection.metaRefunded").replace("{amount}", `−$${money(m.refunds)}`)})
                        </span>
                      )}
                    </span>
                  ))
                )}
              </p>

              <ListToolbar
                search={{
                  value: search,
                  onChange: setSearch,
                  placeholder:
                    view === "taken"
                      ? t("monPayments.searchTaken")
                      : view === "owed"
                        ? t("monPayments.searchOwed")
                        : t("monPayments.searchPrepaid"),
                }}
                shown={view === "owed" ? owedList.total : view === "taken" ? takenList.total : prepaidList.total}
                total={
                  view === "owed"
                    ? owedList.counts?.all ?? 0
                    : view === "taken"
                      ? takenList.counts?.all ?? 0
                      : prepaidList.counts?.all ?? 0
                }
                unitLabel={
                  view === "owed"
                    ? t("billing.invoicesCount")
                    : view === "taken"
                      ? t("monPayments.unitReceipts")
                      : t("monPayments.unitPatients")
                }
                groups={
                  view === "taken"
                    ? [
                        {
                          key: "status",
                          variant: "segmented",
                          value: receiptFilter,
                          onChange: (v: string) => setReceiptFilter(v as ReceiptFilter),
                          options: (Object.keys(RECEIPT_FILTERS) as ReceiptFilter[]).map((id) => ({
                            value: id,
                            label: t(RECEIPT_FILTERS[id]),
                            count: takenList.counts?.[id] ?? 0,
                          })),
                        },
                        {
                          key: "window",
                          variant: "segmented",
                          value: window_,
                          onChange: (v: string) => setWindow(v as WindowId),
                          options: (Object.keys(WINDOWS) as WindowId[]).map((id) => ({
                            value: id,
                            label: t(WINDOWS[id]),
                          })),
                        },
                      ]
                    : undefined
                }
              />

              {/* ── Who owes money, longest overdue first ─────────────────── */}
              {view === "owed" &&
                (owed.length === 0 ? (
                  <ListGap list={owedList} what={t("monPayments.whatOwed")}>
                    <EmptyState
                      icon={FaCashRegister}
                      title={q ? t("monPayments.noOwedMatch").replace("{q}", q) : t("monPayments.nothingUnpaid")}
                    />
                  </ListGap>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-ink-200 bg-card">
                    <table className="table-cards w-full text-sm">
                      <thead className="bg-ink-50/80 text-xs text-ink-500">
                        <tr>
                          <th className="px-4 py-3 text-start">{t("billing.colPatient")}</th>
                          <th className="px-4 py-3 text-start">{t("monCommon.invoice")}</th>
                          <th className="px-4 py-3 text-start">{t("money.due")}</th>
                          <th className="px-4 py-3 text-end">{t(MONEY_KEY.billTotal)}</th>
                          <th className="px-4 py-3 text-end">{t(MONEY_KEY.paid)}</th>
                          <th className="px-4 py-3 text-end">{t(MONEY_KEY.unpaid)}</th>
                          <th className="px-4 py-3" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-100">
                        {owed.map((r) => (
                          <tr
                            key={r.id}
                            tabIndex={0}
                            aria-label={t("monCommon.openMoneyFileOf").replace("{name}", r.patient_name)}
                            onClick={() => openFile(r.patient_id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openFile(r.patient_id);
                              }
                            }}
                            className="cursor-pointer transition-colors hover:bg-brand-50/60 focus-visible:bg-brand-50/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400"
                          >
                            <td className="card-title px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Avatar name={r.patient_name} size="sm" />
                                <span className="font-medium text-ink-900">{r.patient_name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-ink-600">
                              {r.invoice_number}
                            </td>
                            <td className="px-4 py-3 text-ink-600">
                              {formatDateBeirut(r.due_date)}
                              {r.days_overdue > 0 && (
                                <Badge tone="brick" className="ms-2">
                                  {t("monCommon.daysOverdue").replace("{n}", String(r.days_overdue))}
                                </Badge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-end tabular-nums text-ink-900">
                              ${money(r.total_amount)}
                            </td>
                            <td className="px-4 py-3 text-end tabular-nums text-leaf-700">
                              ${money(r.amount_paid)}
                            </td>
                            <td className="px-4 py-3 text-end font-semibold tabular-nums text-brick-700">
                              ${money(r.remaining)}
                            </td>
                            <td className="px-4 py-3 text-end" onClick={(e) => e.stopPropagation()}>
                              {/* One act: the money for this bill. */}
                              {canTake && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    setReceiving({
                                      patient: { id: r.patient_id, label: r.patient_name },
                                      invoiceId: r.id,
                                    })
                                  }
                                >
                                  <FaMoneyBillWave /> {t(MONEY_KEY.receivePayment)}
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <ShowMore shown={owed.length} total={owedList.total} loading={owedList.loadingMore} onClick={owedList.loadMore} />
                  </div>
                ))}

              {/* ── Receipts and refunds, newest first ───────────────────── */}
              {view === "taken" &&
                (taken.length === 0 ? (
                  <ListGap list={takenList} what={t("monPayments.whatReceipts")}>
                    <EmptyState
                      icon={FaReceipt}
                      title={q ? t("monPayments.noReceiptMatch").replace("{q}", q) : t(`monPayments.nothingReceived.${window_}`)}
                    />
                  </ListGap>
                ) : (
                  <ul className="divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-200 bg-card">
                    {taken.map((r) => {
                      const held = r.figures?.held ?? 0;
                      const open = () => openFile(r.patient_id);
                      return (
                        <li
                          key={r.id}
                          tabIndex={0}
                          aria-label={t("monCommon.openMoneyFileOf").replace("{name}", r.patient_name)}
                          onClick={open}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              open();
                            }
                          }}
                          className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-brand-50/60 focus-visible:bg-brand-50/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400"
                        >
                          <span
                            className={`w-24 shrink-0 text-sm font-semibold tabular-nums ${
                              r.kind === "refund" ? "text-brick-700" : "text-leaf-700"
                            }`}
                          >
                            {r.kind === "refund" ? "−" : "+"}${money(r.amount)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-ink-700">
                                {r.document_number}
                              </span>
                              <span className="font-medium text-ink-900">{r.patient_name}</span>
                              <Badge tone="neutral" className="capitalize">
                                {methodWord(t, r.payment_method)}
                              </Badge>
                              {r.kind === "refund" ? (
                                <Badge tone="brick">
                                  {r.source
                                    ? t("monCommon.outOf").replace("{number}", r.source.document_number)
                                    : t("monCommon.refundLower")}
                                </Badge>
                              ) : (
                                r.status !== "refund" && (
                                  <Badge tone={RECEIPT_STATUS_TONE[r.status]}>
                                    {t(RECEIPT_STATUS_KEY[r.status])}
                                  </Badge>
                                )
                              )}
                              {r.kind === "payment" && held > 0 && (
                                <Badge tone="brand">
                                  {t("monCommon.amountPrepaid").replace("{amount}", `$${money(held)}`)}
                                </Badge>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-ink-500">
                              {r.kind === "refund"
                                ? r.reason
                                : [
                                    ...r.allocations.map(
                                      (a) =>
                                        `$${money(a.amount)} → ${a.invoice?.invoice_number ?? t("monCommon.anInvoice")}`,
                                    ),
                                    ...r.refunds.map((f) =>
                                      t("monCommon.refundedLine")
                                        .replace("{amount}", `−$${money(f.amount)}`)
                                        .replace("{number}", f.document_number),
                                    ),
                                  ].join(" · ") || t("monCommon.prepaidNotOnInvoice")}
                              {r.kind === "payment" && r.notes && ` · ${r.notes}`}
                            </div>
                          </div>
                          <div className="text-end text-xs text-ink-500">
                            <div className="tabular-nums">{formatDateBeirut(r.payment_date)}</div>
                            {r.taken_by && <div>{t("monCommon.byName").replace("{name}", r.taken_by)}</div>}
                          </div>
                          <div onClick={(e) => e.stopPropagation()}>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={t("monCommon.printNumber").replace("{number}", r.document_number)}
                              onClick={() => printReceipt(r)}
                            >
                              <FaPrint />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ))}
              {view === "taken" && taken.length > 0 && (
                <ShowMore shown={taken.length} total={takenList.total} loading={takenList.loadingMore} onClick={takenList.loadMore} />
              )}

              {/* ── Who is holding prepaid money ──────────────────────────── */}
              {view === "prepaid" &&
                (prepaid.length === 0 ? (
                  <ListGap list={prepaidList} what={t("monPayments.whatPrepaid")}>
                    <EmptyState
                      icon={FaPiggyBank}
                      title={q ? t("monPayments.nobodyMatches").replace("{q}", q) : t("monPayments.nobodyPrepaid")}
                    />
                  </ListGap>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-ink-200 bg-card">
                    <table className="table-cards w-full text-sm">
                      <thead className="bg-ink-50/80 text-xs text-ink-500">
                        <tr>
                          <th className="px-4 py-3 text-start">{t("billing.colPatient")}</th>
                          <th className="px-4 py-3 text-start">{t("monPayments.since")}</th>
                          <th className="px-4 py-3 text-start">{t("monPayments.receipts")}</th>
                          <th className="px-4 py-3 text-end">{t(MONEY_KEY.prepaid)}</th>
                          <th className="px-4 py-3" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-100">
                        {prepaid.map((r) => (
                          <tr
                            key={r.patient_id}
                            tabIndex={0}
                            aria-label={t("monCommon.openMoneyFileOf").replace("{name}", r.patient_name)}
                            onClick={() => openFile(r.patient_id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openFile(r.patient_id);
                              }
                            }}
                            className="cursor-pointer transition-colors hover:bg-brand-50/60 focus-visible:bg-brand-50/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400"
                          >
                            <td className="card-title px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Avatar name={r.patient_name} size="sm" />
                                <span className="font-medium text-ink-900">{r.patient_name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-ink-600">{formatDateBeirut(r.since)}</td>
                            <td className="px-4 py-3 text-ink-600">{r.receipts}</td>
                            <td className="px-4 py-3 text-end font-semibold tabular-nums text-brand-800">
                              ${money(r.prepaid)}
                            </td>
                            <td className="px-4 py-3 text-end" onClick={(e) => e.stopPropagation()}>
                              {/* One act: hand it back. A bill takes it by itself. */}
                              {canRefund && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setRefunding({ id: r.patient_id, label: r.patient_name, prepaid: r.prepaid })
                                  }
                                >
                                  <FaUndo /> {t(MONEY_KEY.refund)}
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <ShowMore shown={prepaid.length} total={prepaidList.total} loading={prepaidList.loadingMore} onClick={prepaidList.loadMore} />
                  </div>
                ))}
            </>
          )}

      {/* ── Who is paying, when no bill was named ───────────────────────────── */}
      <Modal
        isOpen={picking}
        onClose={() => setPicking(false)}
        title={t("monPayments.pickTitle")}
        description={t("monPayments.pickDescription")}
        maxWidth="max-w-lg"
      >
        {/* The API searches, so a clinic of any size answers as fast. */}
        <PatientPicker
          value={null}
          autoFocus
          onChange={(p) => {
            if (!p) return;
            setPicking(false);
            setReceiving({ patient: { id: p.id, label: p.name }, invoiceId: null });
          }}
        />
      </Modal>

      {/* Money in. */}
      <ReceivePaymentModal
        patient={receiving?.patient ?? null}
        open={!!receiving}
        initialInvoiceId={receiving?.invoiceId ?? null}
        onClose={() => setReceiving(null)}
        onReceived={(outcome) => {
          const who = receiving?.patient.label ?? t("monPayments.thePatient");
          setReceiving(null);
          refresh();
          sayReceived(who, outcome);
        }}
      />

      {/* Money back. */}
      <RefundPrepaidModal
        patient={refunding}
        onClose={() => setRefunding(null)}
        onRefunded={refresh}
      />
    </>
  );
}
