"use client";

import { FaCashRegister, FaClipboardList, FaFileInvoiceDollar, FaHistory } from "react-icons/fa";
import { SectionMenu, type MenuItem } from "@/components/ui/SectionMenu";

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
  const items: MenuItem<MoneySection>[] = [
    { id: "quote", label: "Quote", icon: FaClipboardList },
    { id: "invoices", label: "Invoices", icon: FaFileInvoiceDollar, count: counts?.invoices },
    { id: "payments", label: "Payments", icon: FaCashRegister, count: counts?.payments },
    { id: "history", label: "History", icon: FaHistory },
  ];
  return <SectionMenu label="Money file" items={items} current={current} onChange={onChange} />;
}
