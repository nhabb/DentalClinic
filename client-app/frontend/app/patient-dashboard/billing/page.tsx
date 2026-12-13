"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { FaChevronDown } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { cn, formatDateBeirut } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { PatientHeader } from "@/components/patient-portal/PatientHeader";

// ─── Types ────────────────────────────────────────────────────────────────────

type LineItem = { id: number; procedure_name: string; amount: number };

type InvoicePayment = {
  id: number;
  amount: number;
  payment_method: string;
  notes?: string;
  created_at: string;
};

type TreatmentInvoice = {
  id: number;
  /** The clinic's invoice number (IV26-00017). */
  invoice_number: string;
  procedure_date: string;
  /** When payment is due. */
  due_date: string;
  notes?: string;
  subtotal: number;
  discount_amount: number;
  discount_reason?: string | null;
  total_amount: number;
  amount_paid: number;
  remaining_amount: number;
  status: "open" | "partial" | "paid" | "cancelled";
  created_at: string;
  line_items: LineItem[];
  invoice_payments: InvoicePayment[];
};

const STATUS_TONE: Record<string, BadgeTone> = { open: "honey", partial: "honey", paid: "leaf", cancelled: "neutral" };

const money = (n: number) => `$${n.toFixed(2)}`;

// ─── Page ─────────────────────────────────────────────────────────────────────

/** The patient's own invoices: what each charged, what was paid, what is still unpaid. */
export default function PatientBillingPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const w = (key: string) => t(`patientPortal.billing.${key}`);
  /** A word from a keyed list, or the raw value when the list has no word for it. */
  const word = (group: string, value: string) => {
    const key = `patientPortal.billing.${group}.${value}`;
    const text = t(key);
    return text === key ? value : text;
  };

  const [invoices, setInvoices] = useState<TreatmentInvoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const meRes = await apiFetch("/api/auth/me");
        if (!meRes.ok) {
          router.push("/login");
          return;
        }
        const dbUser = await meRes.json();

        const res = await apiFetch(`/api/patient/billing/invoices?user_id=${dbUser.id}&limit=100`);
        if (!res.ok) {
          setIsLoading(false);
          return;
        }
        const json = await res.json();
        const raw = Array.isArray(json.data) ? json.data : [];
        setInvoices(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          raw.map((inv: any) => ({
            ...inv,
            id: Number(inv.id),
            invoice_number: inv.invoice_number ?? `#${inv.id}`,
            due_date: inv.due_date ?? inv.procedure_date,
            subtotal: Number(inv.subtotal ?? inv.total_amount),
            discount_amount: Number(inv.discount_amount ?? 0),
            total_amount: Number(inv.total_amount),
            amount_paid: Number(inv.amount_paid),
            remaining_amount: Number(inv.remaining_amount),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            line_items: (inv.line_items ?? []).map((li: any) => ({ ...li, id: Number(li.id), amount: Number(li.amount) })),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            invoice_payments: (inv.invoice_payments ?? []).map((p: any) => ({ ...p, id: Number(p.id), amount: Number(p.amount) })),
          })),
        );
      } catch {
        // silent
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleExpand = (id: number) => setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="min-h-screen bg-background">
      <PatientHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-ink-900">{w("title")}</h1>
          <p className="mt-1 text-sm text-ink-500">{w("subtitle")}</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : invoices.length === 0 ? (
          <p className="border-t border-ink-200 py-6 text-sm text-ink-500">{w("empty")}</p>
        ) : (
          <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-card">
            {invoices.map((inv) => {
              const isExpanded = expandedId === inv.id;
              const owed = inv.status === "open" || inv.status === "partial";
              return (
                <li key={inv.id}>
                  <button
                    type="button"
                    onClick={() => toggleExpand(inv.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-start hover:bg-ink-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium tabular-nums text-ink-900">{w("invoice").replace("{number}", inv.invoice_number)}</span>
                        <Badge tone={STATUS_TONE[inv.status] ?? "neutral"}>{word("status", inv.status)}</Badge>
                      </span>
                      <span className="mt-0.5 block text-[13px] tabular-nums text-ink-500">
                        {formatDateBeirut(inv.procedure_date)}
                        {owed && <> · {w("due").replace("{date}", formatDateBeirut(inv.due_date))}</>}
                      </span>
                    </span>
                    <span className="text-end">
                      <span className="block text-sm font-semibold tabular-nums text-ink-900">{money(inv.total_amount)}</span>
                      {owed && (
                        <span className="block text-[13px] tabular-nums text-ink-500">
                          {w("unpaid")} {money(inv.remaining_amount)}
                        </span>
                      )}
                    </span>
                    <FaChevronDown className={cn("shrink-0 text-xs text-ink-400", isExpanded && "rotate-180")} aria-hidden />
                  </button>

                  {isExpanded && (
                    <div className="space-y-5 border-t border-ink-100 px-4 py-4">
                      <dl className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <dt className="text-[13px] text-ink-500">{w("total")}</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{money(inv.total_amount)}</dd>
                        </div>
                        <div className="border-s border-ink-200 ps-4">
                          <dt className="text-[13px] text-ink-500">{w("paid")}</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{money(inv.amount_paid)}</dd>
                        </div>
                        <div className="border-s border-ink-200 ps-4">
                          <dt className="text-[13px] text-ink-500">{w("unpaid")}</dt>
                          <dd className={cn("mt-0.5 font-semibold tabular-nums", inv.remaining_amount > 0 ? "text-brick-700" : "text-ink-900")}>
                            {money(inv.remaining_amount)}
                          </dd>
                        </div>
                      </dl>

                      {inv.notes && <p className="text-sm text-ink-600">{inv.notes}</p>}

                      <div>
                        <h2 className="mb-1 text-sm font-semibold text-ink-900">{w("procedures")}</h2>
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-ink-200 text-[13px] text-ink-500">
                              <th className="py-2 text-start font-medium">{w("procedure")}</th>
                              <th className="py-2 text-end font-medium">{w("amount")}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-ink-100">
                            {inv.line_items.map((li) => (
                              <tr key={li.id}>
                                <td className="py-2 text-ink-800">{li.procedure_name}</td>
                                <td className="py-2 text-end tabular-nums text-ink-800">{money(li.amount)}</td>
                              </tr>
                            ))}
                            {inv.discount_amount > 0 && (
                              <tr>
                                <td className="py-2 text-ink-600">{w("discountLine")}</td>
                                <td className="py-2 text-end tabular-nums text-ink-600">−{money(inv.discount_amount)}</td>
                              </tr>
                            )}
                            <tr className="font-semibold">
                              <td className="py-2 text-ink-900">{w("total")}</td>
                              <td className="py-2 text-end tabular-nums text-ink-900">{money(inv.total_amount)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {inv.invoice_payments.length > 0 && (
                        <div>
                          <h2 className="mb-1 text-sm font-semibold text-ink-900">{w("payments")}</h2>
                          <ul className="divide-y divide-ink-100 text-sm">
                            {inv.invoice_payments.map((p) => (
                              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2">
                                <span>
                                  <span className="font-medium tabular-nums text-ink-900">{money(p.amount)}</span>
                                  <span className="ms-2 text-ink-500">{word("methods", p.payment_method)}</span>
                                  {p.notes && <span className="ms-2 text-ink-500">{p.notes}</span>}
                                </span>
                                <span className="tabular-nums text-ink-500">{formatDateBeirut(p.created_at)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
