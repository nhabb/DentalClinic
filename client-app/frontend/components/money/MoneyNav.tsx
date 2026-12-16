"use client";

import { FaCashRegister, FaClipboardList, FaFileInvoiceDollar, FaHistory } from "react-icons/fa";
import { SectionMenu, type MenuItem } from "@/components/ui/SectionMenu";
import { useTranslation } from "@/lib/i18n";
import { MONEY_KEY } from "@/components/billing/money-words";

/** The stages of one patient's money file, one shown at a time. */
export type MoneySection = "quote" | "invoices" | "payments" | "history";

export const MONEY_SECTIONS: readonly MoneySection[] = ["quote", "invoices", "payments", "history"];

/** The money file's menu: Quote, Invoices, Payments, History. */
export function MoneyNav({
  current,
  counts,
  onChange,
}: {
  current: MoneySection;
  counts?: Partial<Record<MoneySection, number>>;
  onChange: (section: MoneySection) => void;
}) {
  const { t } = useTranslation();
  const items: MenuItem<MoneySection>[] = [
    { id: "quote", label: t(MONEY_KEY.quote), icon: FaClipboardList },
    { id: "invoices", label: t(MONEY_KEY.bills), icon: FaFileInvoiceDollar, count: counts?.invoices },
    { id: "payments", label: t("nav.payments"), icon: FaCashRegister, count: counts?.payments },
    { id: "history", label: t("monCommon.history"), icon: FaHistory },
  ];
  return <SectionMenu label={t("monPage.eyebrow")} items={items} current={current} onChange={onChange} />;
}
