"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  FaBan,
  FaChevronDown,
  FaExchangeAlt,
  FaFileInvoiceDollar,
  FaMoneyBillWave,
  FaPlus,
  FaPrint,
  FaRegClock,
  FaTrash,
} from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { cn, formatDateBeirut } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { money } from "@/components/billing/quote-doc";
import {
  INVOICE_STATUS_KEY,
  INVOICE_STATUS_TONE,
  MONEY_KEY,
  methodWord,
} from "@/components/billing/money-words";
import {
  daysOverdue,
  isLive,
  printInvoice,
  type Invoice,
  type InvoicePayment,
} from "@/components/billing/invoice-doc";
import { NewInvoiceModal, type IssueOutcome } from "@/components/billing/NewInvoiceModal";
import {
  confirmPasswordHeaders,
  PasswordConfirmModal,
} from "@/components/billing/PasswordConfirmModal";
import { CancelBillModal } from "./CancelBillModal";
import { SectionCard } from "./SectionCard";

/*
 * Bills: every bill of this patient, newest first, each one opening in place
 * to show its lines, the money on it, and the three corrections a bill can
 * take — replace, cancel, and (admin, with a password) delete. The one act a
 * bill row carries on its face is the one that happens every day: receive
 * payment on an unpaid bill. Everything else waits inside the row.
 */

type Props = {
  patient: { id: number; label: string };
  invoices: Invoice[];
  reload: (silent?: boolean) => Promise<void>;
  /** Receive money for one bill: the page owns the dialog. */
  onReceive: (invoiceId: number) => void;
  /** A bill to open on arrival (from a link), if any. */
  initialExpanded?: number | null;
  /** A bill to replace on arrival (from a link): the builder opens on it. */
  initialReplace?: number | null;
  /** Open the builder on arrival (from a link). */
  initialNewBill?: boolean;
};

function StatusBadge({ status }: { status: Invoice["status"] }) {
  const { t } = useTranslation();
  return (
    <Badge tone={INVOICE_STATUS_TONE[status] ?? "neutral"} dot>
      {INVOICE_STATUS_KEY[status] ? t(INVOICE_STATUS_KEY[status]) : status}
    </Badge>
  );
}

export function BillsSection({
  patient,
  invoices,
  reload,
  onReceive,
  initialExpanded = null,
  initialReplace = null,
  initialNewBill = false,
}: Props) {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const canCreate = can("billing:create");
  const canEdit = can("billing:edit");
  const canReplace = canCreate && canEdit;
  const canDelete = can("billing:delete");

  const [expanded, setExpanded] = useState<Set<number>>(
    () => new Set(initialExpanded ? [initialExpanded] : []),
  );
  const [builder, setBuilder] = useState<{ open: boolean; replacing: Invoice | null }>({
    open: initialNewBill,
    replacing: null,
  });
  const [cancelling, setCancelling] = useState<Invoice | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "invoice" | "payment"; id: number; label: string } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState("");

  useEffect(() => {
    if (initialExpanded) setExpanded((s) => new Set(s).add(initialExpanded));
  }, [initialExpanded]);

  // A link that asks to replace a bill: open the builder on it once it is loaded.
  const [replaceDone, setReplaceDone] = useState(false);
  useEffect(() => {
    if (!initialReplace || replaceDone) return;
    const target = invoices.find((i) => i.id === initialReplace);
    if (!target) return;
    setReplaceDone(true);
    if (isLive(target)) setBuilder({ open: true, replacing: target });
  }, [initialReplace, invoices, replaceDone]);

  const rows = useMemo(
    () =>
      [...invoices].sort(
        (a, b) =>
          new Date(b.procedure_date).getTime() - new Date(a.procedure_date).getTime() || b.id - a.id,
      ),
    [invoices],
  );

  const toggle = (id: number) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleCreated = async (invoice: Invoice, outcome: IssueOutcome) => {
    setBuilder({ open: false, replacing: null });
    const drawn =
      outcome.paidFromBalance > 0
        ? t("monCommon.paidFromPrepaid").replace("{amount}", `$${money(outcome.paidFromBalance)}`)
        : "";
    const owed =
      invoice.remaining_amount > 0
        ? t("monCommon.amountUnpaid").replace("{amount}", `$${money(invoice.remaining_amount)}`)
        : t("monCommon.paidInFull");
    const issued = outcome.replaced
      ? t("monCommon.replacedIssued")
          .replace("{old}", outcome.replaced.invoice_number)
          .replace("{number}", invoice.invoice_number)
      : t("monCommon.issued").replace("{number}", invoice.invoice_number);
    toast.success([issued, drawn, owed].filter(Boolean).join(" "));
    setExpanded((s) => new Set(s).add(invoice.id));
    await reload(true);
  };

  const handleConfirmedDelete = async (password: string) => {
    if (!confirm) return;
    setConfirmBusy(true);
    setConfirmError("");
    const path =
      confirm.kind === "invoice"
        ? `/api/billing/invoices/${confirm.id}`
        : `/api/billing/payments/${confirm.id}`;
    try {
      const res = await apiFetch(path, {
        method: "DELETE",
        headers: confirmPasswordHeaders(password),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setConfirmError(err.message ?? t("monBills.deleteRefused"));
        return;
      }
      toast.success(confirm.kind === "invoice" ? t("monBills.invoiceDeleted") : t("monBills.paymentRemoved"));
      setConfirm(null);
      await reload(true);
    } catch {
      setConfirmError(t("monBills.deleteFailed"));
    } finally {
      setConfirmBusy(false);
    }
  };

  const live = invoices.filter(isLive);
  const meta =
    invoices.length === 0
      ? t("monBills.noInvoiceYet")
      : `${(live.length === 1 ? t("monCommon.invoiceCountOne") : t("monCommon.invoiceCount")).replace("{n}", String(live.length))}${
          invoices.length > live.length
            ? ` · ${t("monBills.cancelledCount").replace("{n}", String(invoices.length - live.length))}`
            : ""
        }`;

  return (
    <>
      <SectionCard
        id="bills"
        title={t(MONEY_KEY.bills)}
        icon={<FaFileInvoiceDollar />}
        meta={meta}
        acts={
          canCreate ? (
            <Button size="sm" onClick={() => setBuilder({ open: true, replacing: null })}>
              <FaPlus /> {t("monCommon.newInvoice")}
            </Button>
          ) : undefined
        }
      >
        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-ink-200 px-4 py-8 text-center text-sm text-ink-500">
            {t("monBills.empty")}
          </div>
        ) : (
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-200">
            {rows.map((inv) => {
              const open = expanded.has(inv.id);
              const late = daysOverdue(inv);
              const unpaid = isLive(inv) && inv.remaining_amount > 0;
              return (
                <li key={inv.id} className={cn(inv.status === "cancelled" && "bg-ink-50/50")}>
                  {/* The row: what the bill is and where it stands. Click to open it. */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={open}
                    onClick={() => toggle(inv.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggle(inv.id);
                      }
                    }}
                    className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-brand-50/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400"
                  >
                    <FaChevronDown
                      aria-hidden
                      className={cn("shrink-0 text-xs text-ink-400 transition-transform", open && "rotate-180")}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-ink-700">{inv.invoice_number}</span>
                        <StatusBadge status={inv.status} />
                        {inv.replaced_by && (
                          <Badge tone="brand">
                            {t(MONEY_KEY.replacedBy)} {inv.replaced_by.invoice_number}
                          </Badge>
                        )}
                        {late > 0 && (
                          <Badge tone="brick" icon={FaRegClock}>
                            {t("monCommon.daysOverdue").replace("{n}", String(late))}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-ink-500">
                        {formatDateBeirut(inv.procedure_date)} ·{" "}
                        {t("patientPortal.billing.due").replace("{date}", formatDateBeirut(inv.due_date))} ·{" "}
                        {(inv.line_items.length === 1 ? t("monCommon.itemCountOne") : t("monCommon.itemCount")).replace(
                          "{n}",
                          String(inv.line_items.length),
                        )}
                        {inv.replaces &&
                          ` · ${t("monCommon.replacesLower").replace("{number}", inv.replaces.invoice_number)}`}
                      </div>
                    </div>

                    <dl className="flex items-center gap-5 text-xs tabular-nums">
                      <div>
                        <dt className="text-xs text-ink-500">{t(MONEY_KEY.billTotal)}</dt>
                        <dd className="text-sm font-semibold tabular-nums text-ink-900">${money(inv.total_amount)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-500">{t(MONEY_KEY.paid)}</dt>
                        <dd className="text-sm font-semibold text-leaf-700">${money(inv.amount_paid)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-500">{t(MONEY_KEY.unpaid)}</dt>
                        <dd
                          className={cn(
                            "text-sm font-semibold",
                            inv.remaining_amount > 0 ? "text-brick-700" : "text-ink-400",
                          )}
                        >
                          ${money(inv.remaining_amount)}
                        </dd>
                      </div>
                    </dl>

                    {/* The everyday act, and only that one, on the row's face. */}
                    {canCreate && unpaid && (
                      <div onClick={(e) => e.stopPropagation()}>
                        <Button size="sm" onClick={() => onReceive(inv.id)}>
                          <FaMoneyBillWave /> {t(MONEY_KEY.receivePayment)}
                        </Button>
                      </div>
                    )}
                  </div>

                  {open && (
                    <div className="space-y-4 border-t border-ink-100 bg-ink-50/40 px-4 py-4 sm:ps-12">
                      {inv.status === "cancelled" && (
                        <p className="rounded-lg border border-ink-200 bg-card px-3 py-2 text-sm text-ink-700">
                          <strong>{t("patientPortal.billing.status.cancelled")}</strong>
                          {inv.cancelled_at
                            ? ` ${t("monBills.onDate").replace("{date}", formatDateBeirut(inv.cancelled_at))}`
                            : ""}
                          : {inv.cancel_reason}
                        </p>
                      )}
                      {inv.replaces && (
                        <p className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-900">
                          {t("monBills.replacesNote")
                            .split("{number}")
                            .map((part, i) => (
                              <span key={i}>
                                {i > 0 && <strong>{inv.replaces?.invoice_number}</strong>}
                                {part}
                              </span>
                            ))}
                        </p>
                      )}
                      {inv.notes && <p className="text-sm italic text-ink-600">{inv.notes}</p>}

                      <table className="w-full overflow-hidden rounded-lg border border-ink-200 bg-card text-sm">
                        <tbody className="divide-y divide-ink-100">
                          {inv.line_items.map((li) => (
                            <tr key={li.id}>
                              <td className="px-3 py-2 text-ink-800">
                                {li.procedure_name}
                                {li.tooth_number && (
                                  <span className="ms-2 inline-block rounded bg-blue-50 px-1.5 py-0.5 text-xs font-semibold text-brand">
                                    {t("monCommon.tooth").replace("{n}", li.tooth_number)}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2 text-end tabular-nums text-ink-800">${money(li.amount)}</td>
                            </tr>
                          ))}
                          {(inv.discount_amount > 0 || inv.vat_amount > 0) && (
                            <tr className="text-ink-600">
                              <td className="px-3 py-2">{t("monBills.subtotal")}</td>
                              <td className="px-3 py-2 text-end tabular-nums">${money(inv.subtotal)}</td>
                            </tr>
                          )}
                          {inv.discount_amount > 0 && (
                            <tr className="text-ink-600">
                              <td className="px-3 py-2">
                                {t("patientPortal.billing.discountLine")}
                                {inv.discount_reason && (
                                  <span className="ms-2 text-xs italic text-ink-500">{inv.discount_reason}</span>
                                )}
                              </td>
                              <td className="px-3 py-2 text-end tabular-nums">−${money(inv.discount_amount)}</td>
                            </tr>
                          )}
                          {inv.vat_amount > 0 && (
                            <tr className="text-ink-600">
                              <td className="px-3 py-2">{t("monCommon.vatPercent").replace("{p}", String(inv.vat_percent))}</td>
                              <td className="px-3 py-2 text-end tabular-nums">${money(inv.vat_amount)}</td>
                            </tr>
                          )}
                          <tr className="bg-ink-50 font-semibold">
                            <td className="px-3 py-2">{t(MONEY_KEY.billTotal)}</td>
                            <td className="px-3 py-2 text-end tabular-nums">${money(inv.total_amount)}</td>
                          </tr>
                        </tbody>
                      </table>

                      {inv.invoice_payments.length > 0 && (
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-medium text-ink-500">
                            {t("monBills.moneyOnInvoice")}
                          </h4>
                          {inv.invoice_payments.map((p: InvoicePayment) => (
                            <div
                              key={p.id}
                              className={cn(
                                "flex items-center justify-between rounded-lg px-3 py-2 text-sm",
                                p.kind === "refund" ? "bg-red-50" : "bg-card ring-1 ring-inset ring-ink-100",
                              )}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={cn("font-semibold tabular-nums", p.kind === "refund" ? "text-red-700" : "text-ink-800")}>
                                  {p.kind === "refund" ? "−" : ""}${money(p.amount)}
                                </span>
                                {p.document_number && (
                                  <span className="font-mono text-xs text-ink-600">{p.document_number}</span>
                                )}
                                <span className="text-xs capitalize text-ink-500">{methodWord(t, p.payment_method)}</span>
                                {(p.reason ?? p.notes) && (
                                  <span className="text-xs italic text-ink-500">{p.reason ?? p.notes}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-ink-500">
                                <span>{formatDateBeirut(p.payment_date)}</span>
                                {canDelete && inv.status !== "cancelled" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmError("");
                                      setConfirm({
                                        kind: "payment",
                                        id: p.id,
                                        label: t(p.kind === "refund" ? "monBills.refundOf" : "monBills.paymentOf").replace(
                                          "{amount}",
                                          `$${money(p.amount)}`,
                                        ),
                                      });
                                    }}
                                    className="rounded p-1 text-red-300 hover:text-red-600"
                                    title={t("monBills.removeRowHint")}
                                  >
                                    <FaTrash className="text-xs" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* The corrections, inside the bill, in the order they are needed. */}
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-ink-200/70 pt-3">
                        <Button size="sm" variant="ghost" onClick={() => printInvoice(inv)}>
                          <FaPrint /> {inv.status === "paid" ? t("monBills.printReceipt") : t("monCommon.print")}
                        </Button>
                        {canReplace && isLive(inv) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            title={t("monBills.replaceHint")}
                            onClick={() => setBuilder({ open: true, replacing: inv })}
                          >
                            <FaExchangeAlt /> {t(MONEY_KEY.replaceBill)}
                          </Button>
                        )}
                        {canEdit && isLive(inv) && (
                          <Button size="sm" variant="ghost" onClick={() => setCancelling(inv)}>
                            <FaBan /> {t("monCommon.cancelInvoice")}
                          </Button>
                        )}
                        {canDelete && inv.invoice_payments.length === 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="ms-auto text-red-500 hover:text-red-700"
                            title={t("monBills.deleteHint")}
                            onClick={() => {
                              setConfirmError("");
                              setConfirm({
                                kind: "invoice",
                                id: inv.id,
                                label: t("monBills.invoiceLabel").replace("{number}", inv.invoice_number),
                              });
                            }}
                          >
                            <FaTrash /> {t("common.delete")}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <NewInvoiceModal
        open={builder.open}
        onClose={() => setBuilder({ open: false, replacing: null })}
        patient={patient}
        replacing={builder.replacing}
        onCreated={handleCreated}
      />

      <CancelBillModal
        invoice={cancelling}
        onClose={() => setCancelling(null)}
        onCancelled={() => void reload(true)}
      />

      <PasswordConfirmModal
        open={!!confirm}
        title={confirm?.kind === "payment" ? t("monBills.confirmRemoveRow") : t("monBills.confirmDeleteInvoice")}
        description={confirm ? t("monBills.confirmText").replace("{what}", confirm.label) : ""}
        busy={confirmBusy}
        error={confirmError}
        onConfirm={handleConfirmedDelete}
        onClose={() => {
          if (!confirmBusy) setConfirm(null);
        }}
      />
    </>
  );
}
