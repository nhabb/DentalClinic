"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { FaFileInvoiceDollar, FaTooth } from "react-icons/fa";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/lib/auth/useSignOut";
import { useTranslation } from "@/lib/i18n";
import { money } from "@/components/billing/quote-doc";
import { ReceivePaymentModal, type ReceiveOutcome } from "@/components/billing/ReceivePaymentModal";
import { RefundPrepaidModal } from "@/components/billing/RefundPrepaidModal";
import { useMoneyFile } from "@/components/money/useMoneyFile";
import { MoneySummary } from "@/components/money/MoneySummary";
import { QuoteSection } from "@/components/money/QuoteSection";
import { BillsSection } from "@/components/money/BillsSection";
import { PaymentsSection } from "@/components/money/PaymentsSection";
import { MoneyTimeline } from "@/components/money/MoneyTimeline";
import { MONEY_SECTIONS, MoneyNav, type MoneySection } from "@/components/money/MoneyNav";

/*
 * One patient's money, on one page.
 *
 * The four stages — plan and quote, bills, payments, history — used to be
 * four pages, each with a drawer, and every act sent the desk to another
 * page with a query string. Here they are sections of one page, read from one
 * answer, and every act is a dialog on this page: price a line, give the
 * quote, record the agreement, issue a bill, replace or cancel it, receive a
 * payment, refund prepaid money. The sidebar pages are lists; a row opens
 * this page.
 *
 * One stage shows at a time, picked from a menu like Settings'. The others
 * stay mounted, only hidden, so an open bill or a half-typed price survives
 * a look at another stage.
 *
 * The address bar can say which stage to land on: `?section=quote|invoices|payments|history`,
 * `?bill=<id>` opens that bill, `?receive=<invoiceId|1>` opens Receive payment
 * (for that bill, or for whatever they owe), `?refund=1` opens Refund,
 * `?new=bill` opens the builder.
 */
export default function PatientMoneyPage() {
  const params = useParams<{ id: string }>();
  const patientId = Number(params?.id);
  const router = useRouter();
  const { t } = useTranslation();
  const handleLogout = useSignOut();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const { file, loading, refreshing, missing, reload, setPlan, inFlight } = useMoneyFile(patientId);

  /** The two money acts, owned here so both sections share one dialog each. */
  const [receiving, setReceiving] = useState<{ invoiceId: number | null } | null>(null);
  const [refunding, setRefunding] = useState(false);
  const [section, setSection] = useState<MoneySection>("quote");

  /** What the link asked for, read once. */
  const [arrival, setArrival] = useState<{
    bill: number | null;
    replace: number | null;
    newBill: boolean;
  } | null>(null);
  useEffect(() => {
    if (arrival) return;
    const q = new URLSearchParams(window.location.search);
    const bill = Number(q.get("bill")) || null;
    const replace = Number(q.get("replace")) || null;
    const receive = Number(q.get("receive"));
    const refund = q.get("refund") === "1";
    const newBill = q.get("new") === "bill";
    const asked = q.get("section") as MoneySection | null;
    setArrival({ bill: bill ?? replace, replace, newBill });
    if (receive) setReceiving({ invoiceId: receive > 1 ? receive : null });
    if (refund) setRefunding(true);
    // The stage the link is about: a bill's, a payment's, or the one named.
    if (bill || replace || newBill) setSection("invoices");
    else if (receive || refund) setSection("payments");
    else if (asked && MONEY_SECTIONS.includes(asked)) setSection(asked);
    if (q.toString()) window.history.replaceState(null, "", `/admin/billing/patient/${patientId}`);
  }, [arrival, patientId]);

  /** Shows a stage and keeps it in the address, so a reload lands on it again. */
  const showSection = (next: MoneySection) => {
    setSection(next);
    window.history.replaceState(null, "", `/admin/billing/patient/${patientId}?section=${next}`);
  };

  const sayReceived = (who: string, o: ReceiveOutcome) => {
    const went = o.applied.map((a) => `${a.invoice_number} $${money(a.amount)}`);
    toast.success(
      [
        t("monCommon.receivedFrom")
          .replace("{number}", o.receipt.document_number)
          .replace("{amount}", `$${money(o.receipt.amount)}`)
          .replace("{name}", who),
        went.length > 0 ? t("monCommon.receivedPaid").replace("{list}", went.join(", ")) : "",
        o.prepaid > 0 ? t("monCommon.receivedStaysPrepaid").replace("{amount}", `$${money(o.prepaid)}`) : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  };

  const prepaid = file?.figures?.credit_held ?? 0;

  return (
    <div className="flex min-h-screen bg-white">
      <AdminSidebar
        activePage="money"
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminPageHeader
          eyebrow={
            refreshing ? (
              <span className="text-brand-700">{t("monPage.eyebrowUpdating")}</span>
            ) : (
              t("monPage.eyebrow")
            )
          }
          title={file?.patient.label ?? (loading ? "…" : t("billing.colPatient"))}
          actions={[
            { key: "chart", label: t("monCommon.openDentalPlan"), icon: <FaTooth />, href: `/admin/patients?patient=${patientId}&tab=chart` },
            { key: "money", label: t("nav.money"), icon: <FaFileInvoiceDollar />, href: "/admin/money" },
          ]}
        />

        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          {loading && !file ? (
            <LoadingSpinner label={t("monPage.loading")} />
          ) : missing || !file ? (
            <EmptyState
              icon={FaFileInvoiceDollar}
              title={t("monPage.notFound")}
              action={
                <Button variant="outline" onClick={() => router.push("/admin/money")}>
                  {t("monPage.backToMoney")}
                </Button>
              }
            />
          ) : (
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="flex items-center gap-3">
                <span className="hidden sm:block">
                  <Avatar name={file.patient.label} size="md" />
                </span>
                <div className="min-w-0 flex-1">
                  {file.figures && (
                    <MoneySummary
                      figures={file.figures}
                      planFigures={file.planFigures}
                      plan={file.plan}
                      invoices={file.invoices}
                    />
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4 md:flex-row md:gap-8">
                <MoneyNav
                  current={section}
                  counts={{ invoices: file.invoices.length, payments: file.receipts.length }}
                  onChange={showSection}
                />
                <div className="min-w-0 flex-1">
                  <div hidden={section !== "quote"}>
                    <QuoteSection
                      patient={file.patient}
                      plan={file.plan}
                      setPlan={setPlan}
                      reload={reload}
                      inFlight={inFlight}
                    />
                  </div>
                  <div hidden={section !== "invoices"}>
                    <BillsSection
                      patient={file.patient}
                      invoices={file.invoices}
                      reload={reload}
                      onReceive={(invoiceId) => setReceiving({ invoiceId })}
                      initialExpanded={arrival?.bill ?? null}
                      initialReplace={arrival?.replace ?? null}
                      initialNewBill={arrival?.newBill ?? false}
                    />
                  </div>
                  <div hidden={section !== "payments"}>
                    <PaymentsSection
                      receipts={file.receipts}
                      prepaid={prepaid}
                      onReceive={() => setReceiving({ invoiceId: null })}
                      onRefund={() => setRefunding(true)}
                    />
                  </div>
                  <div hidden={section !== "history"}>
                    <MoneyTimeline invoices={file.invoices} receipts={file.receipts} plan={file.plan} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {file && (
        <>
          <ReceivePaymentModal
            patient={file.patient}
            open={!!receiving}
            initialInvoiceId={receiving?.invoiceId ?? null}
            onClose={() => setReceiving(null)}
            onReceived={(outcome) => {
              setReceiving(null);
              sayReceived(file.patient.label, outcome);
              void reload(true);
            }}
          />
          <RefundPrepaidModal
            patient={refunding ? { ...file.patient, prepaid } : null}
            onClose={() => setRefunding(false)}
            onRefunded={() => void reload(true)}
          />
        </>
      )}

    </div>
  );
}
