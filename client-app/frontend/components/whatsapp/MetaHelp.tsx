"use client";

import { Fragment, type ReactNode } from "react";
import { FaChevronDown } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";

/*
 * The help a non-technical owner needs, in plain words and in the order the
 * clicks happen. Each block is a <details> so the card stays short until a
 * question comes up.
 */

type Mark = (inner: string) => ReactNode;

/**
 * A translated sentence with marked parts: <b>bold</b>, <i>stressed</i> and
 * <code>code</code>, plus any mark a caller adds (EmailHelp's <v>). The marks
 * are the same in every language, so each language orders its words freely.
 */
export function rich(text: string, marks: Record<string, Mark> = {}): ReactNode[] {
  const render: Record<string, Mark> = {
    b: (s) => <strong>{s}</strong>,
    i: (s) => <em>{s}</em>,
    code: (s) => <code>{s}</code>,
    ...marks,
  };
  const parts: ReactNode[] = [];
  let from = 0;
  for (const m of text.matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)) {
    const mark = render[m[1]];
    if (!mark) continue;
    const at = m.index ?? 0;
    parts.push(text.slice(from, at), <Fragment key={at}>{mark(m[2])}</Fragment>);
    from = at + m[0].length;
  }
  parts.push(text.slice(from));
  return parts;
}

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

export function WhereToFind() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waMetaHelp.whereTitle")}>
      <Step n={1}>{rich(t("waMetaHelp.where1"))}</Step>
      <Step n={2}>{rich(t("waMetaHelp.where2"))}</Step>
      <Step n={3}>{rich(t("waMetaHelp.where3"))}</Step>
      <Step n={4}>{rich(t("waMetaHelp.where4"))}</Step>
      <Step n={5}>{rich(t("waMetaHelp.where5"))}</Step>
    </Expander>
  );
}

export function NumberInApp() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waMetaHelp.appTitle")}>
      <p>{t("waMetaHelp.appIntro")}</p>
      <Step n={1}>{t("waMetaHelp.app1")}</Step>
      <Step n={2}>{t("waMetaHelp.app2")}</Step>
      <Step n={3}>{t("waMetaHelp.app3")}</Step>
      <p className="text-ink-500">{t("waMetaHelp.appNote")}</p>
    </Expander>
  );
}

export function GoodToKnow() {
  const { t } = useTranslation();
  return (
    <Expander title={t("waMetaHelp.costTitle")}>
      <ul className="list-disc space-y-1 ps-5">
        <li>{t("waMetaHelp.cost1")}</li>
        <li>{t("waMetaHelp.cost2")}</li>
        <li>{t("waMetaHelp.cost3")}</li>
        <li>{t("waMetaHelp.cost4")}</li>
      </ul>
    </Expander>
  );
}

export function DeliveryReceipts({ webhookUrl, verifyToken, hasSecret }: { webhookUrl: string | null; verifyToken: string | null; hasSecret: boolean }) {
  const { t } = useTranslation();
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* the field is selectable */
    }
  };
  return (
    <Expander title={t("waMetaHelp.receiptsTitle")}>
      <p>{rich(t("waMetaHelp.receiptsText"))}</p>
      {!hasSecret && (
        <p className="rounded-lg bg-honey-50 px-3 py-2 text-xs text-honey-800 ring-1 ring-inset ring-honey-200">
          {t("waMetaHelp.noSecret")}
        </p>
      )}
      {webhookUrl ? (
        <div className="space-y-2">
          <Field label={t("waMetaHelp.callbackUrl")} value={webhookUrl} onCopy={copy} />
          <Field label={t("waMetaHelp.verifyToken")} value={verifyToken ?? ""} onCopy={copy} />
        </div>
      ) : (
        <p className="text-ink-500">{t("waMetaHelp.addressLater")}</p>
      )}
    </Expander>
  );
}

function Field({ label, value, onCopy }: { label: string; value: string; onCopy: (v: string) => void }) {
  const { t } = useTranslation();
  return (
    <div>
      <div className="mb-1 text-xs font-medium text-ink-600">{label}</div>
      <div className="flex items-center gap-2">
        <input readOnly value={value} dir="ltr" className="h-9 w-full rounded-lg border border-ink-200 bg-ink-50 px-2 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
        <button type="button" onClick={() => onCopy(value)} className="press h-9 shrink-0 rounded-lg border border-ink-200 px-3 text-xs font-medium hover:bg-ink-50">
          {t("patients.copyLink")}
        </button>
      </div>
    </div>
  );
}
