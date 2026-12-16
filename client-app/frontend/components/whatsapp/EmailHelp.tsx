"use client";

import type { ReactNode } from "react";
import { FaChevronDown } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import { rich } from "./MetaHelp";

/*
 * The help a non-technical owner needs to set email reminders up, in plain
 * words and in the order the clicks happen: which option to pick, then
 * where each value is found in Gmail, Outlook and a hosting provider, then
 * what to do when the test fails. Each block is a <details> so the card
 * stays short until a question comes up.
 */

function Expander({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="group border-b border-ink-200 first:border-t" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-medium text-ink-800 hover:text-ink-950 [&::-webkit-details-marker]:hidden">
        {title}
        <FaChevronDown className="size-3 shrink-0 text-ink-400 group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-2 pb-4 text-sm text-ink-700">{children}</div>
    </details>
  );
}

const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <p className="flex gap-3">
    <span className="w-4 shrink-0 text-end tabular-nums text-ink-400">{n}.</span>
    <span>{children}</span>
  </p>
);

/** A value to type into the form, shown the way it must be typed. */
const V = ({ children }: { children: ReactNode }) => <code className="rounded bg-ink-100 px-1 py-0.5 font-mono text-[12px] text-ink-900">{children}</code>;

/** A help sentence whose <v>…</v> parts are values to type, drawn as V. */
const withValues = (text: string) => rich(text, { v: (s) => <V>{s}</V> });

export function WhichOption({ platformAvailable }: { platformAvailable: boolean }) {
  const { t } = useTranslation();
  return (
    <Expander title={t("waEmailHelp.whichTitle")} defaultOpen>
      <p>{rich(t("waEmailHelp.which1").replace("{notYet}", platformAvailable ? "" : ` ${t("waEmailHelp.notYet")}`))}</p>
      <p>{rich(t("waEmailHelp.which2"))}</p>
      <p className="text-xs text-ink-500">{rich(t("waEmailHelp.which3"))}</p>
    </Expander>
  );
}

export function GmailSteps() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waEmailHelp.gmailTitle")}>
      <Step n={1}>{rich(t("waEmailHelp.gmail1"))}</Step>
      <Step n={2}>{rich(t("waEmailHelp.gmail2"))}</Step>
      <Step n={3}>{withValues(t("waEmailHelp.gmail3"))}</Step>
      <Step n={4}>{t("waEmailHelp.gmail4")}</Step>
      <p className="text-xs text-ink-500">{t("waEmailHelp.gmailAdmin")}</p>
    </Expander>
  );
}

export function OutlookSteps() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waEmailHelp.outlookTitle")}>
      <Step n={1}>{withValues(t("waEmailHelp.outlook1"))}</Step>
      <Step n={2}>{rich(t("waEmailHelp.outlook2"))}</Step>
      <Step n={3}>{rich(t("waEmailHelp.outlook3"))}</Step>
      <Step n={4}>{t("waEmailHelp.saveThenTest")}</Step>
    </Expander>
  );
}

export function HostingSteps() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waEmailHelp.hostingTitle")}>
      <Step n={1}>{rich(t("waEmailHelp.hosting1"))}</Step>
      <Step n={2}>{withValues(t("waEmailHelp.hosting2"))}</Step>
      <Step n={3}>{withValues(t("waEmailHelp.hosting3"))}</Step>
      <Step n={4}>{rich(t("waEmailHelp.hosting4"))}</Step>
      <Step n={5}>{t("waEmailHelp.hosting5")}</Step>
    </Expander>
  );
}

export function EmailTroubles() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waEmailHelp.troublesTitle")}>
      <p>{rich(t("waEmailHelp.trouble1"))}</p>
      <p>{rich(t("waEmailHelp.trouble2"))}</p>
      <p>{rich(t("waEmailHelp.trouble3"))}</p>
      <p>{rich(t("waEmailHelp.trouble4"))}</p>
      <p>{rich(t("waEmailHelp.trouble5"))}</p>
      <p>{rich(t("waEmailHelp.trouble6"))}</p>
    </Expander>
  );
}

export function EmailGoodToKnow() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waEmailHelp.goodTitle")}>
      <p>{t("waEmailHelp.good1")}</p>
      <p>{t("waEmailHelp.good2")}</p>
      <p>{t("waEmailHelp.good3")}</p>
      <p>{t("waEmailHelp.good4")}</p>
    </Expander>
  );
}
