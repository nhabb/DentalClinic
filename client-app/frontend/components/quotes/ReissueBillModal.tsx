"use client";

import { useEffect, useState } from "react";
import { FaExchangeAlt } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/Modal";
import { FormField, inputClass } from "@/components/ui/FormField";
import { useTranslation } from "@/lib/i18n";
import { MONEY_KEY } from "@/components/billing/money-words";
import { normalizeInvoice, type Invoice } from "@/components/billing/invoice-doc";
import { replaceBody, replacementLines } from "@/components/billing/replace-bill";
import { money, readError, type PlanLine } from "@/components/billing/quote-doc";
import { AdminPasswordField } from "@/components/billing/AdminPasswordField";
import { confirmPasswordHeaders } from "@/components/billing/PasswordConfirmModal";

/*
 * Billed lines got new prices on the quote: the bill is reissued once, with
 * all of them.
 *
 * A bill the patient holds must not change under them, so a billed line's
 * price is frozen and the correction is a replacement: the old bill is
 * cancelled with the reason, a new one is issued with the same lines at the
 * new prices, the two point at each other, and the money received on the old
 * one moves across. The quote lets the desk type every new price first and
 * then reissue the bill one time, here, with nothing else to decide but the
 * reason. It used to open this dialog for every single price.
 */

export type PriceChange = {
  line: PlanLine;
  /** The price typed on the quote. */
  amount: number;
};

export type Reissue = {
  invoiceId: number | string;
  invoiceNumber: string | null;
  changes: PriceChange[];
};

interface Props {
  reissue: Reissue | null;
  onClose: () => void;
  /** The new bill, so the page can re-read the plan and say what happened. */
  onDone: (answer: { invoice: Invoice; cancelled: Invoice; paidFromPrepaid: number }) => void;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

type Translate = (key: string) => string;

const nameOf = (l: PlanLine, t: Translate) =>
  `${l.procedure}${l.tooth ? ` ${t("monReissue.toothSuffix").replace("{n}", l.tooth)}` : ""}`;

/** The API keeps a reason to 500 characters; a long list of lines is summed up instead. */
const REASON_MAX = 500;
const fitReason = (full: string, count: number, t: Translate) =>
  full.length <= REASON_MAX ? full : t("monReissue.reasonSummary").replace("{n}", String(count));

/** "Veneers (tooth 25) $550 → $600, Crown (tooth 26) $500 → $450" */
export const describeChanges = (changes: PriceChange[], t: Translate) =>
  changes.map((c) => `${nameOf(c.line, t)} $${money(c.line.amount ?? 0)} → $${money(c.amount)}`).join(", ");

export function ReissueBillModal({ reissue, onClose, onDone }: Props) {
  const { t } = useTranslation();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState("");
  /** The admin's password, when the bill being reissued has money on it. */
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!reissue) return;
    let cancelled = false;
    setInvoice(null);
    setError("");
    setPassword("");
    setLoading(true);
    // The reason is filled in the page's language once, when the dialog opens.
    setReason(
      fitReason(
        t("monReissue.reason").replace("{changes}", describeChanges(reissue.changes, t)),
        reissue.changes.length,
        t,
      ),
    );
    (async () => {
      try {
        const res = await apiFetch(`/api/billing/invoices/${reissue.invoiceId}`);
        if (!res.ok) throw new Error(await readError(res, t("monReissue.openFailed")));
        if (!cancelled) setInvoice(normalizeInvoice(await res.json()));
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reissue]);

  if (!reissue) return null;
  const { changes, invoiceNumber } = reissue;

  // The bill's lines with the changed ones at their new prices. A line is
  // found by its chart record, which is what ties the quote line to the bill.
  const newPrice = new Map(changes.map((c) => [String(c.line.record_id), c.amount]));
  const lines = invoice
    ? replacementLines(invoice).map((l) => {
        const amount = l.recordId !== null ? newPrice.get(String(l.recordId)) : undefined;
        return amount === undefined ? l : { ...l, amount };
      })
    : [];
  const matched = new Set(
    lines.filter((l) => l.recordId !== null && newPrice.has(String(l.recordId))).map((l) => String(l.recordId)),
  );
  const unmatched = changes.filter((c) => !matched.has(String(c.line.record_id)));
  const oldTotal = invoice?.total_amount ?? 0;
  const newLines = lines.reduce((s, l) => s + l.amount, 0);
  const newTotal = invoice
    ? round2((newLines - invoice.discount_amount) * (1 + invoice.vat_percent / 100))
    : 0;

  const submit = async () => {
    if (!invoice) return;
    setError("");
    if (reason.trim().length < 3) return setError(t("monReissue.errReason"));
    const moneyOnIt = invoice.amount_paid > 0;
    if (moneyOnIt && !password)
      return setError(t("monReissue.errPassword"));
    setSaving(true);
    try {
      const res = await apiFetch(`/api/billing/invoices/${invoice.id}/replace`, {
        method: "POST",
        headers: moneyOnIt ? confirmPasswordHeaders(password) : {},
        body: JSON.stringify(replaceBody(invoice, lines, reason)),
      });
      if (!res.ok) throw new Error(await readError(res, t("monReissue.failed")));
      const answer = await res.json();
      const drawn = (answer.paid_from_balance ?? []) as { amount: number | string }[];
      onDone({
        invoice: normalizeInvoice(answer.invoice),
        cancelled: normalizeInvoice(answer.cancelled),
        paidFromPrepaid: round2(drawn.reduce((s, m) => s + Number(m.amount), 0)),
      });
      // The page closes it: it decides whether another bill is next.
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={!!reissue}
      onClose={onClose}
      title={t("monReissue.title").replace("{number}", invoiceNumber ?? t("monReissue.theInvoice"))}
      description={t("monReissue.description")}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        {loading ? (
          <p className="py-4 text-center text-sm text-gray-500">{t("monReissue.reading")}</p>
        ) : invoice ? (
          <div className="space-y-1 rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm">
            {changes.map((c) => (
              <div key={String(c.line.record_id)} className="flex justify-between gap-3">
                <span className="text-gray-600">{nameOf(c.line, t)}</span>
                <span className="font-semibold tabular-nums text-gray-900">
                  ${money(c.line.amount ?? 0)} → ${money(c.amount)}
                </span>
              </div>
            ))}
            <div className="mt-1 flex justify-between gap-3 border-t border-gray-200 pt-2">
              <span className="text-gray-600">{t(MONEY_KEY.billTotal)}</span>
              <span className="font-semibold tabular-nums text-gray-900">
                ${money(oldTotal)} → ${money(newTotal)}
              </span>
            </div>
            {invoice.amount_paid > 0 && (
              <p className="pt-1 text-xs text-gray-500">
                {(newTotal > invoice.amount_paid
                  ? t("monReissue.moneyUsedUnpaid").replace("{rest}", `$${money(round2(newTotal - invoice.amount_paid))}`)
                  : t("monReissue.moneyUsedPrepaid")
                ).replace("{amount}", `$${money(invoice.amount_paid)}`)}
              </p>
            )}
            {unmatched.length > 0 && (
              <p className="pt-1 text-xs text-red-600">
                {t("monReissue.unmatched").replace("{names}", unmatched.map((c) => nameOf(c.line, t)).join(", "))}
              </p>
            )}
          </div>
        ) : null}

        <FormField label={t("monCommon.reasonRequired")}>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={inputClass}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") void submit();
            }}
          />
        </FormField>
        {invoice && invoice.amount_paid > 0 && (
          <AdminPasswordField value={password} onChange={setPassword} onEnter={() => void submit()} />
        )}

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-gray-200 pt-3">
          <Button variant="outline" onClick={onClose} disabled={saving} className="mr-auto">
            {t("monReissue.notNow")}
          </Button>
          <Button onClick={submit} disabled={saving || loading || !invoice || unmatched.length > 0}>
            <FaExchangeAlt className="mr-2" />
            {saving ? t("monReissue.reissuing") : t("monReissue.submit").replace("{amount}", `$${money(newTotal)}`)}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
