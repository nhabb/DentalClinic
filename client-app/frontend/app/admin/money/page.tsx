"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FaCashRegister,
  FaClipboardList,
  FaFileInvoiceDollar,
  FaPiggyBank,
  FaSearch,
  FaWallet,
} from "react-icons/fa";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { useSignOut } from "@/lib/auth/useSignOut";
import { QuotesPanel } from "@/components/billing/QuotesPanel";
import { SectionMenu, type MenuItem } from "@/components/ui/SectionMenu";
import { FindPatient } from "@/components/money/FindPatient";
import { PaymentsBoard, type PaymentsView } from "@/components/money/PaymentsBoard";
import { InvoicesBoard } from "@/components/money/InvoicesBoard";
import { useTranslation } from "@/lib/i18n";

/*
 * Money: the one entry for patients' money (Quotes, Billing and Payments
 * were three sidebar pages reaching the same money). Its first section finds
 * a patient and opens their money file, where the quote, invoices, payments
 * and history live with every act; until something is typed it lists the
 * unpaid invoices, so the page opens on work. The other sections are the lists that
 * only make sense across the clinic: who owes, what came in, who holds
 * prepaid money, every invoice, every quote; each row opens that patient's
 * file. What the clinic pays its suppliers stays on Expenses.
 *
 * `?section=` lands on a section and is kept in the address. The old pages
 * (/admin/billing, /admin/payments, /admin/quotes) forward here.
 */

export type MoneyHomeSection = "patients" | "unpaid" | "received" | "prepaid" | "invoices" | "quotes";

const SECTIONS: readonly MoneyHomeSection[] = ["patients", "unpaid", "received", "prepaid", "invoices", "quotes"];

/** Each section's name, as an i18n key: the menu entry and the list's heading. */
const SECTION_KEY: Record<MoneyHomeSection, string> = {
  patients: "money.findPatient",
  unpaid: "money.unpaid",
  received: "money.received",
  prepaid: "money.prepaid",
  invoices: "money.bills",
  quotes: "nav.quotes",
};
const SECTION_ICON = {
  patients: FaSearch,
  unpaid: FaWallet,
  received: FaCashRegister,
  prepaid: FaPiggyBank,
  invoices: FaFileInvoiceDollar,
  quotes: FaClipboardList,
} as const;

/** The payments list each payments section shows. */
const PAYMENTS_VIEW: Partial<Record<MoneyHomeSection, PaymentsView>> = {
  unpaid: "owed",
  received: "taken",
  prepaid: "prepaid",
};

export default function MoneyPage() {
  const router = useRouter();
  const handleLogout = useSignOut();
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [section, setSection] = useState<MoneyHomeSection>("patients");

  // The section from the address: read after the first paint, the page is server-rendered first.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("section") as MoneyHomeSection | null;
    if (asked && SECTIONS.includes(asked)) setSection(asked);
  }, []);

  const show = (next: MoneyHomeSection) => {
    setSection(next);
    window.history.replaceState(null, "", next === "patients" ? "/admin/money" : `/admin/money?section=${next}`);
  };

  const items: MenuItem<MoneyHomeSection>[] = SECTIONS.map((id) => ({
    id,
    label: t(SECTION_KEY[id]),
    icon: SECTION_ICON[id],
    group: id === "patients" ? undefined : t("money.acrossTheClinic"),
  }));

  const paymentsView = PAYMENTS_VIEW[section];
  const heading =
    section === "patients" ? null : <h2 className="text-base font-semibold text-ink-900">{t(SECTION_KEY[section])}</h2>;

  return (
    <div className="flex min-h-screen bg-white">
      <AdminSidebar
        activePage="money"
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminPageHeader title={t("nav.money")} />

        <main className="flex-1 overflow-auto">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-8 md:flex-row md:gap-8">
            <SectionMenu label={t("nav.money")} items={items} current={section} onChange={show} />
            <div className="min-w-0 flex-1">
              {section === "patients" && <FindPatient onShowUnpaid={() => show("unpaid")} />}
              {/* One board for the three payments lists, so switching between them keeps its figures. */}
              {paymentsView && <PaymentsBoard view={paymentsView} heading={heading} />}
              {section === "invoices" && <InvoicesBoard heading={heading} />}
              {section === "quotes" && (
                <>
                  <div className="mb-4">{heading}</div>
                  <QuotesPanel onOpenPatient={(pt) => router.push(`/admin/billing/patient/${pt.id}?section=quote`)} />
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
