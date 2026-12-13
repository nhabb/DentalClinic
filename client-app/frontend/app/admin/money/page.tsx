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
import { MONEY_WORD } from "@/components/billing/money-words";
import { QuotesPanel } from "@/components/billing/QuotesPanel";
import { SectionMenu, type MenuItem } from "@/components/money/MoneyNav";
import { FindPatient } from "@/components/money/FindPatient";
import { PaymentsBoard, type PaymentsView } from "@/components/money/PaymentsBoard";
import { InvoicesBoard } from "@/components/money/InvoicesBoard";
import { SectionHeading } from "@/components/money/SectionHeading";

/*
 * Money: the one entry for patients' money (Quotes, Billing and Payments
 * were three sidebar pages reaching the same money). Its first section finds
 * a patient and opens their money file, where the quote, invoices, payments
 * and history live with every act. The other sections are the lists that
 * only make sense across the clinic: who owes, what came in, who holds
 * prepaid money, every invoice, every quote; each row opens that patient's
 * file. What the clinic pays its suppliers stays on Expenses.
 *
 * `?section=` lands on a section and is kept in the address. The old pages
 * (/admin/billing, /admin/payments, /admin/quotes) forward here.
 */

export type MoneyHomeSection = "patients" | "unpaid" | "received" | "prepaid" | "invoices" | "quotes";

const SECTIONS: readonly MoneyHomeSection[] = ["patients", "unpaid", "received", "prepaid", "invoices", "quotes"];

const ACROSS = MONEY_WORD.acrossTheClinic;
const ITEMS: MenuItem<MoneyHomeSection>[] = [
  { id: "patients", label: "Find a patient", icon: FaSearch },
  { id: "unpaid", label: MONEY_WORD.unpaid, icon: FaWallet, group: ACROSS },
  { id: "received", label: "Received", icon: FaCashRegister, group: ACROSS },
  { id: "prepaid", label: MONEY_WORD.prepaid, icon: FaPiggyBank, group: ACROSS },
  { id: "invoices", label: "Invoices", icon: FaFileInvoiceDollar, group: ACROSS },
  { id: "quotes", label: "Quotes", icon: FaClipboardList, group: ACROSS },
];

/** What each list is, said once at its top. */
const HEADINGS: Record<Exclude<MoneyHomeSection, "patients">, { title: string; text: string }> = {
  unpaid: { title: MONEY_WORD.unpaid, text: "Every invoice not fully paid, longest overdue first." },
  received: { title: "Received", text: "Receipts and refunds: what the drawer is counted against." },
  prepaid: { title: MONEY_WORD.prepaid, text: "Patients holding money no invoice has claimed yet." },
  invoices: { title: "Invoices", text: "Every invoice in the clinic." },
  quotes: { title: "Quotes", text: "Every patient's plan: priced, given to them, agreed." },
};

/** The payments list each payments section shows. */
const PAYMENTS_VIEW: Partial<Record<MoneyHomeSection, PaymentsView>> = {
  unpaid: "owed",
  received: "taken",
  prepaid: "prepaid",
};

export default function MoneyPage() {
  const router = useRouter();
  const handleLogout = useSignOut();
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

  const paymentsView = PAYMENTS_VIEW[section];
  const heading = section === "patients" ? null : <SectionHeading {...HEADINGS[section]} />;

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
          title="Money"
          subtitle="Open a patient for their quote, invoices and payments; the lists show the whole clinic."
        />

        <main className="flex-1 overflow-auto">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-8 md:flex-row md:gap-8">
            <SectionMenu label="Money" items={ITEMS} current={section} onChange={show} />
            <div className="min-w-0 flex-1">
              {section === "patients" && <FindPatient />}
              {/* One board for the three payments lists, so switching between them keeps its figures. */}
              {paymentsView && <PaymentsBoard view={paymentsView} heading={heading} />}
              {section === "invoices" && <InvoicesBoard heading={heading} />}
              {section === "quotes" && (
                <>
                  <div className="mb-5">{heading}</div>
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
