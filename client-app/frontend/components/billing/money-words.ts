import type { BadgeTone } from "@/components/ui/Badge";
import type { ReceiptStatus } from "./receipt-doc";

/*
 * One word per concept, spelled in one place.
 *
 * The same quantity used to carry six names. A patient's unpaid balance was
 * "Remaining" on the invoice table, "Owed" in the payment drawer, "Still owed"
 * in the account modal, "Due now" in the history modal, "Outstanding" on the
 * stats strip and "Balance due" on the printed invoice — and two of those were
 * rendered by modals stacked on each other, reading two different endpoints.
 * Nobody could tell whether the numbers disagreed or the words did.
 *
 * The set below is deliberately made of pairs, each with its opposite:
 *
 *     Quote total  the priced course of treatment (it was also "Plan total")
 *     Invoiced     what the invoices came to      <-> Not yet invoiced
 *     Received     money the patient handed over, net of refunds
 *     Applied      the part of it put on invoices
 *     Paid         of an invoice only: what was applied to it <-> Unpaid
 *     Prepaid      money received that is on no invoice yet. It used to be
 *                  "credit on account" in one place and "balance" in another;
 *                  to a normal person a balance is what you owe, so the word
 *                  is gone from every screen.
 *     Receive payment / Refund   the two money acts, named as the desk
 *                  names them: money came in, money went back
 *     Replace invoice / Replaces / Replaced by   the chain a corrected invoice makes
 *
 * Invoice, never "bill", for what a patient is charged (2026-12-11): a bill is
 * what a supplier sends the clinic, and Expenses keeps that word. Money
 * received is Received, never "Total paid": Paid had come to mean two things.
 * The database comments and the AI assistant use the same words (backend
 * migration 20261211130000_money_glossary_comments).
 *
 * Paid and Unpaid are used of one invoice, of one patient and of the whole
 * clinic. That is not drift: the scope is said by where they sit — an invoice row,
 * a patient's file, or under the "Across the clinic" heading. Synonyms are
 * what made scope unreadable, not repetition.
 *
 * Screens read the i18n keys; the print helpers (`printInvoice`, `printPlan`)
 * produce English-only documents and read the constants directly. The English
 * values in `lib/i18n/translations/en.json` must match `MONEY_WORD`, and there
 * is no spec holding them together yet — a drift shows up as a printed
 * document disagreeing with the screen it was printed from.
 */

export const MONEY_WORD = {
  planTotal: "Quote total",
  notYetBilled: "Not yet invoiced",
  billed: "Invoiced",
  paid: "Paid",
  unpaid: "Unpaid",
  prepaid: "Prepaid",
  received: "Received",
  applied: "Applied",
  billTotal: "Invoice total",
  acrossTheClinic: "Across the clinic",
  bills: "Invoices",
  replaceBill: "Replace invoice",
  replaces: "Replaces",
  replacedBy: "Replaced by",
  quote: "Quote",
  quoteTotal: "Quote total",
  receivePayment: "Receive payment",
  refund: "Refund",
} as const;

export type MoneyWord = keyof typeof MONEY_WORD;

/** The i18n key for each word, for the React screens. */
export const MONEY_KEY: Record<MoneyWord, string> = Object.fromEntries(
  (Object.keys(MONEY_WORD) as MoneyWord[]).map((k) => [k, `money.${k}`]),
) as Record<MoneyWord, string>;

// ── Where a plan line stands ────────────────────────────────────────────────

/**
 * The chain a plan line walks, matching the server's `PlanLineState`:
 * planned → done → billed → part paid → paid.
 *
 * The last two come from the line's invoice. Money is allocated to a bill and
 * there is no edge from an allocation to a line, so "how much of this line is
 * paid" is not a fact anyone holds — how far its bill has been settled is.
 */
export type PlanLineState =
  | "planned"
  | "done"
  | "billed"
  | "part_paid"
  | "paid";

/** English, for the printed plan (`printPlan`); screens read `PLAN_STATE_KEY`. */
export const PLAN_STATE_LABEL: Record<PlanLineState, string> = {
  planned: "Planned",
  done: "Done, not invoiced",
  billed: "Invoiced",
  part_paid: "Part paid",
  paid: "Paid",
};

/** The i18n key of each plan line state, for the screens. */
export const PLAN_STATE_KEY: Record<PlanLineState, string> = {
  planned: "dentalChart.planned",
  done: "monStatus.planDone",
  billed: MONEY_KEY.billed,
  part_paid: "monStatus.planPartPaid",
  paid: MONEY_KEY.paid,
};

/** A tone means one thing wherever it appears: the same colour on the chart,
 *  in the patient's file and in the printed plan. */
export const PLAN_STATE_TONE: Record<PlanLineState, BadgeTone> = {
  planned: "neutral",
  done: "clay",
  billed: "brand",
  part_paid: "honey",
  paid: "leaf",
};

/** Is this line frozen on an invoice? Never test the state by name for this. */
export const isBilledState = (state: PlanLineState): boolean =>
  state === "billed" || state === "part_paid" || state === "paid";

// ── Where a bill stands ─────────────────────────────────────────────────────

export type InvoiceStatus = "open" | "partial" | "paid" | "cancelled";

export const INVOICE_STATUS_TONE: Record<InvoiceStatus, BadgeTone> = {
  open: "honey",
  partial: "brand",
  paid: "leaf",
  cancelled: "neutral",
};

/** The i18n key of each invoice status: said of one invoice, so French and Arabic agree with it. */
export const INVOICE_STATUS_KEY: Record<InvoiceStatus, string> = {
  open: "patientPortal.billing.status.open",
  partial: "monStatus.invoicePartPaid",
  paid: "patientPortal.billing.status.paid",
  cancelled: "patientPortal.billing.status.cancelled",
};

// ── Where a receipt stands, and how money moved ────────────────────────────

/** The i18n key of each receipt status (the printed receipt keeps `RECEIPT_STATUS_LABEL`). */
export const RECEIPT_STATUS_KEY: Record<ReceiptStatus, string> = {
  open: "monStatus.receiptOpen",
  partly_used: "monStatus.receiptPartlyUsed",
  used: "monStatus.receiptUsed",
  partly_refunded: "monStatus.receiptPartlyRefunded",
  refunded: "monStatus.receiptRefunded",
};

/** The methods `PAYMENT_METHODS` lists, each with its word in en/fr/ar. */
const KNOWN_METHODS = new Set(["cash", "card", "bank_transfer", "cheque", "insurance", "other"]);

/**
 * A payment method's name on screen, in the page's language. The printed
 * receipt keeps the English of `PAYMENT_METHODS`; a method the list does not
 * know (older data) is shown as stored.
 */
export const methodWord = (t: (key: string) => string, method: string): string =>
  KNOWN_METHODS.has(method) ? t(`patientPortal.billing.methods.${method}`) : method.replace(/_/g, " ");
