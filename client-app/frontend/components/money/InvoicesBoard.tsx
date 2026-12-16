"use client";

import { toast } from "sonner";
import { useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api/client";
import { formatDateBeirut } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { ShowMore } from "@/components/ui/ShowMore";
import { useDebounced, usePagedList } from "@/lib/api/paged";
import { usePermissions } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { StatsCard } from "@/components/ui/StatsCard";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListGap } from "@/components/ui/ListGap";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import {
  INVOICE_STATUS_KEY,
  INVOICE_STATUS_TONE,
  MONEY_KEY,
  type InvoiceStatus,
} from "@/components/billing/money-words";
import { NewInvoiceModal, type IssueOutcome } from "@/components/billing/NewInvoiceModal";
import {
  daysOverdue,
  type Invoice,
  normalizeInvoice,
} from "@/components/billing/invoice-doc";
import {
  FaFileInvoiceDollar,
  FaCheckCircle,
  FaClock,
  FaHashtag,
  FaChartLine,
  FaPlus,
} from "react-icons/fa";

/*
 * Invoices (a section of Money): the register of every bill in the clinic, and the one place a
 * bill is started for a patient who has not been picked yet (New bill, then
 * choose the patient). Everything about one patient's money — their plan and
 * quote, their bills with the corrections a bill can take, their payments —
 * lives on that patient's money page, which a row opens.
 */

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const known = status as InvoiceStatus;
  return (
    <Badge tone={INVOICE_STATUS_TONE[known] ?? "neutral"} dot>
      {INVOICE_STATUS_KEY[known] ? t(INVOICE_STATUS_KEY[known]) : status}
    </Badge>
  );
}

/** Every invoice in the clinic; a row opens that patient's money file. */
export function InvoicesBoard({ heading }: { heading?: ReactNode }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { can } = usePermissions();

  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [showBuilder, setShowBuilder] = useState(false);

  /** The clinic's own figures, from the server — not a sum of one page of rows. */
  const [clinicFigures, setClinicFigures] = useState<{
    billed: number;
    paid: number;
    unpaid: number;
    bills: number;
    creditHeld: number;
  } | null>(null);

  // The API searches, filters and counts the bills; the screen shows ten at a time.
  const bq = useDebounced(searchQuery.trim());
  const list = usePagedList<Invoice, { status: Partial<Record<string, number>> }>({
    path: "/api/billing/invoices",
    params: { search: bq, status: selectedStatus === "All" ? undefined : selectedStatus.toLowerCase() },
    map: normalizeInvoice,
    withCounts: true,
  });
  const invoices = list.rows;


  const fetchClinicFigures = async () => {
    try {
      const res = await apiFetch("/api/billing/kpis");
      if (!res.ok) return;
      const all = (await res.json())?.all_time ?? {};
      setClinicFigures({
        billed: Number(all.total_billed ?? 0),
        paid: Number(all.total_collected ?? 0),
        unpaid: Number(all.total_outstanding ?? 0),
        bills: Number(all.total_invoices ?? 0),
        creditHeld: Number(all.total_credit_held ?? 0),
      });
    } catch { /* the dashes stand */ }
  };

  useEffect(() => {
    fetchClinicFigures().finally(() => setIsLoading(false));
  }, []);

  /** A new bill is listed at once; the toast opens the patient's page. */
  const handleInvoiceCreated = async (invoice: Invoice, outcome: IssueOutcome) => {
    await Promise.all([list.reload(), fetchClinicFigures()]);
    const drawn =
      outcome.paidFromBalance > 0
        ? t("monCommon.paidFromPrepaid").replace("{amount}", `$${outcome.paidFromBalance.toFixed(2)}`)
        : "";
    const owed =
      invoice.remaining_amount > 0
        ? t("monCommon.amountUnpaid").replace("{amount}", `$${invoice.remaining_amount.toFixed(2)}`)
        : t("monCommon.paidInFull");
    const issued = t("monCommon.issued").replace("{number}", invoice.invoice_number);
    toast.success([issued, drawn, owed].filter(Boolean).join(" "), {
      action: {
        label: t("monCommon.open"),
        onClick: () => router.push(`/admin/billing/patient/${invoice.patient.id}?bill=${invoice.id}`),
      },
    });
  };

  const byStatus = list.counts?.status ?? {};
  const invoiceStatusCounts: Record<string, number> = {
    All: Object.values(byStatus).reduce<number>((a, n) => a + (n ?? 0), 0),
    Open: byStatus.open ?? 0,
    Partial: byStatus.partial ?? 0,
    Paid: byStatus.paid ?? 0,
    Cancelled: byStatus.cancelled ?? 0,
  };
  const hasInvoiceFilters = !!searchQuery.trim() || selectedStatus !== "All";
  const clearInvoiceFilters = () => { setSearchQuery(""); setSelectedStatus("All"); };

  const openPatient = (inv: Invoice) =>
    router.push(`/admin/billing/patient/${inv.patient.id}?bill=${inv.id}`);


  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">{heading}</div>
        <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => router.push("/admin/billing/analytics")}>
          <FaChartLine /> {t("appointments.viewAnalytics")}
        </Button>
        {can("billing:create") && (
          <Button onClick={() => setShowBuilder(true)}>
            <FaPlus /> {t("monCommon.newInvoice")}
          </Button>
        )}
        </div>
      </div>
          {isLoading ? (
            <LoadingSpinner />
          ) : (
            <>
              <p className="mb-2 text-xs font-medium text-ink-500">
                {t(MONEY_KEY.acrossTheClinic)}
              </p>
              <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatsCard icon={FaFileInvoiceDollar} iconBgClass="bg-blue-100" iconColorClass="text-blue-600" value={clinicMoney(clinicFigures?.billed)} label={t(MONEY_KEY.billed)} />
                <StatsCard icon={FaCheckCircle} iconBgClass="bg-green-100" iconColorClass="text-green-600" value={clinicMoney(clinicFigures?.paid)} label={t(MONEY_KEY.paid)} />
                <StatsCard icon={FaClock} iconBgClass="bg-yellow-100" iconColorClass="text-yellow-600" value={clinicMoney(clinicFigures?.unpaid)} label={t(MONEY_KEY.unpaid)} />
                <StatsCard icon={FaHashtag} iconBgClass="bg-purple-100" iconColorClass="text-purple-600" value={clinicFigures ? String(clinicFigures.bills) : "—"} label={t(MONEY_KEY.bills)} />
              </div>

              <ListToolbar
                search={{ value: searchQuery, onChange: setSearchQuery, placeholder: t("billing.searchPlaceholder") }}
                shown={list.total}
                total={invoiceStatusCounts.All}
                unitLabel={t("billing.invoicesCount")}
                hasActiveFilters={hasInvoiceFilters}
                onClear={clearInvoiceFilters}
                clearLabel={t("common.clearFilters")}
                groups={[
                  {
                    key: "status",
                    variant: "segmented",
                    value: selectedStatus,
                    onChange: setSelectedStatus,
                    options: [
                      { value: "All", label: t("billing.statusAll"), count: invoiceStatusCounts.All },
                      { value: "Open", label: t("billing.statusOpen"), count: invoiceStatusCounts.Open },
                      { value: "Partial", label: t("billing.statusPartial"), count: invoiceStatusCounts.Partial },
                      { value: "Paid", label: t("billing.statusPaid"), count: invoiceStatusCounts.Paid },
                      { value: "Cancelled", label: t("monInvoices.statusCancelled"), count: invoiceStatusCounts.Cancelled },
                    ],
                  },
                ]}
              />

              <div className="overflow-hidden rounded-lg border border-ink-200 bg-card">
                {list.loading && invoices.length === 0 ? (
                  <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-ink-100" />)}</div>
                ) : invoices.length === 0 ? (
                  <ListGap list={list} what={t("monInvoices.what")}>
                    <EmptyState
                      icon={FaFileInvoiceDollar}
                      title={hasInvoiceFilters ? t("billing.noInvoicesDesc") : t("billing.noInvoices")}
                      action={
                        hasInvoiceFilters ? (
                          <Button variant="outline" onClick={clearInvoiceFilters}>{t("common.clearFilters")}</Button>
                        ) : can("billing:create") ? (
                          <Button onClick={() => setShowBuilder(true)}>{t("monCommon.newInvoice")}</Button>
                        ) : undefined
                      }
                    />
                  </ListGap>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table-cards w-full text-sm">
                      <thead className="border-b border-ink-200 bg-ink-50/80">
                        <tr>
                          {[t("monCommon.invoice"), t("billing.colPatient"), t("billing.colDate"), t("money.due"), t("billing.colProcedures"), t(MONEY_KEY.billTotal), t(MONEY_KEY.paid), t(MONEY_KEY.unpaid), t("billing.colStatus")].map((h) => (
                            <th key={h} className="px-5 py-3 text-start text-xs font-medium text-ink-500 whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-100">
                        {invoices.map((inv) => (
                          <tr
                            key={inv.id}
                            tabIndex={0}
                            aria-label={t("monInvoices.openAria")
                              .replace("{name}", `${inv.patient.users.first_name} ${inv.patient.users.last_name}`)
                              .replace("{number}", inv.invoice_number)}
                            onClick={() => openPatient(inv)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openPatient(inv);
                              }
                            }}
                            className="cursor-pointer transition-colors hover:bg-brand-50/60 focus-visible:bg-brand-50/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400"
                          >
                            <td className="px-4 py-3 text-ink-700 font-mono text-xs whitespace-nowrap">{inv.invoice_number}</td>
                            <td className="card-title px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Avatar name={`${inv.patient.users.first_name} ${inv.patient.users.last_name}`} size="sm" />
                                <span className="font-medium text-ink-900">
                                  {inv.patient.users.first_name} {inv.patient.users.last_name}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-ink-600 whitespace-nowrap">{formatDateBeirut(inv.procedure_date)}</td>
                            <td className="px-4 py-3 text-ink-600 whitespace-nowrap">
                              {formatDateBeirut(inv.due_date)}
                              {daysOverdue(inv) > 0 && (
                                <span className="ms-2 text-xs font-medium text-brick-700">
                                  {t("monCommon.daysOverdue").replace("{n}", String(daysOverdue(inv)))}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-ink-600">
                              {inv.line_items.length} {inv.line_items.length !== 1 ? t("billing.items") : t("billing.item")}
                            </td>
                            <td className="px-4 py-3 font-medium tabular-nums text-ink-900">${inv.total_amount.toFixed(2)}</td>
                            <td className="px-4 py-3 tabular-nums text-ink-700">${inv.amount_paid.toFixed(2)}</td>
                            <td className={`px-4 py-3 tabular-nums ${inv.remaining_amount > 0 && inv.status !== "cancelled" ? "font-medium text-brick-700" : "text-ink-500"}`}>${inv.remaining_amount.toFixed(2)}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={inv.status} />
                              {inv.replaced_by && (
                                <span className="mt-1 block text-[11px] text-brand-700">
                                  {t(MONEY_KEY.replacedBy)} {inv.replaced_by.invoice_number}
                                </span>
                              )}
                              {inv.replaces && (
                                <span className="mt-1 block text-[11px] text-ink-500">
                                  {t("monCommon.replacesLower").replace("{number}", inv.replaces.invoice_number)}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <ShowMore shown={invoices.length} total={list.total} loading={list.loadingMore} onClick={list.loadMore} />
              </div>
            </>
          )}

      {/* New bill for a patient not yet chosen: the builder asks who first. */}
      <NewInvoiceModal
        open={showBuilder}
        onClose={() => setShowBuilder(false)}
        onCreated={handleInvoiceCreated}
      />
    </>
  );
}

/** A clinic figure, or a dash while /billing/kpis has not answered. */
function clinicMoney(value: number | undefined): string {
  return value === undefined ? "—" : `$${value.toFixed(2)}`;
}
