"use client";

import { FaMoneyBillWave, FaPrint, FaUndo } from "react-icons/fa";
import { cn, formatDateBeirut } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { money } from "@/components/billing/quote-doc";
import { useTranslation } from "@/lib/i18n";
import { MONEY_KEY, RECEIPT_STATUS_KEY, methodWord } from "@/components/billing/money-words";
import { printReceipt, RECEIPT_STATUS_TONE, type ReceiptRow } from "@/components/billing/receipt-doc";
import { SectionCard } from "./SectionCard";

/*
 * Payments: every receipt (RT) and refund (RF) of this patient, newest first,
 * each saying where its money went. Two acts, in the heading: money in, and
 * money back while something is prepaid. Nothing is moved by hand here;
 * prepaid money finds its bill when the bill is issued.
 */

type Props = {
  receipts: ReceiptRow[];
  prepaid: number;
  onReceive: () => void;
  onRefund: () => void;
};

export function PaymentsSection({ receipts, prepaid, onReceive, onRefund }: Props) {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const canTake = can("billing:create");
  const canRefund = can("billing:edit");

  const received = receipts.filter((r) => r.kind === "payment").reduce((s, r) => s + r.amount, 0);
  const refunded = receipts.filter((r) => r.kind === "refund").reduce((s, r) => s + r.amount, 0);
  const meta =
    receipts.length === 0
      ? t("monPaySection.metaEmpty")
      : `${t("monPaySection.metaReceived").replace("{amount}", `$${money(received)}`)}${
          refunded > 0 ? ` · ${t("monPaySection.metaRefunded").replace("{amount}", `$${money(refunded)}`)}` : ""
        }${prepaid > 0 ? ` · ${t("monCommon.amountPrepaid").replace("{amount}", `$${money(prepaid)}`)}` : ""}`;

  return (
    <SectionCard
      id="payments"
      title={t("nav.payments")}
      icon={<FaMoneyBillWave />}
      meta={meta}
      acts={
        <>
          {canTake && (
            <Button size="sm" onClick={onReceive}>
              <FaMoneyBillWave /> {t(MONEY_KEY.receivePayment)}
            </Button>
          )}
          {canRefund && prepaid > 0 && (
            <Button size="sm" variant="outline" onClick={onRefund}>
              <FaUndo /> {t("monCommon.refundAmount").replace("{amount}", `$${money(prepaid)}`)}
            </Button>
          )}
        </>
      }
    >
      {receipts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-ink-200 px-4 py-8 text-center text-sm text-ink-500">
          {t("monPaySection.empty")}
        </div>
      ) : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-200">
          {receipts.map((r) => {
            const held = r.figures?.held ?? 0;
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span
                  className={cn(
                    "w-24 shrink-0 text-sm font-semibold tabular-nums",
                    r.kind === "refund" ? "text-brick-700" : "text-leaf-700",
                  )}
                >
                  {r.kind === "refund" ? "−" : "+"}${money(r.amount)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-ink-700">{r.document_number}</span>
                    <Badge tone="neutral" className="capitalize">
                      {methodWord(t, r.payment_method)}
                    </Badge>
                    {r.kind === "refund" ? (
                      <Badge tone="brick" icon={FaUndo}>
                        {r.source ? t("monCommon.outOf").replace("{number}", r.source.document_number) : t("monCommon.refundLower")}
                      </Badge>
                    ) : (
                      r.status !== "refund" && (
                        <Badge tone={RECEIPT_STATUS_TONE[r.status]}>{t(RECEIPT_STATUS_KEY[r.status])}</Badge>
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
                            (a) => `$${money(a.amount)} → ${a.invoice?.invoice_number ?? t("monCommon.anInvoice")}`,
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
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={t("monCommon.printNumber").replace("{number}", r.document_number)}
                  onClick={() => printReceipt(r)}
                >
                  <FaPrint />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
