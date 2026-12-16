"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FaEnvelope, FaInbox, FaQuestionCircle, FaSyncAlt, FaUserMd, FaWhatsapp } from "react-icons/fa";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListToolbar, toolbarSelectClass } from "@/components/ui/ListToolbar";
import { ShowMore } from "@/components/ui/ShowMore";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDebounced, usePagedList } from "@/lib/api/paged";
import { formatDateBeirut } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { useTranslation } from "@/lib/i18n";
import { retryMessage, type MessageStatus, type WhatsAppMessage } from "@/lib/api/whatsapp";
import {
  KIND_SHORT,
  LANGUAGE_WORD,
  MESSAGE_STATUS_LABEL,
  MESSAGE_STATUS_MEANING,
  MESSAGE_STATUS_TONE,
  fill,
  messageReason,
  type Translate,
} from "./whatsapp-words";

/*
 * Every message and its fate. One row of filters (status, kind, window) beside
 * a search by patient name or number. The list reloads every minute while
 * visible, since delivery receipts arrive after the send.
 */

const STATUSES: MessageStatus[] = ["queued", "sent", "delivered", "read", "failed", "skipped"];
const KINDS = [
  ["", "remMessages.kind.all"],
  ["appointment_day_before", "remMessages.kind.day_before"],
  ["appointment_morning_of", "remMessages.kind.morning_of"],
  ["booking_confirmation", "remMessages.kind.booking_confirmation"],
  ["unpaid_bill", "remMessages.kind.unpaid_bill"],
  ["recall", "remMessages.kind.recall"],
  ["staff_daily", "remMessages.kind.staff_daily"],
  ["custom", "remTab.ownTitle"],
] as const;
type Window = "today" | "week" | "month" | "all";
const WINDOWS: [Window, string][] = [
  ["today", "common.today"],
  ["week", "remMessages.last7"],
  ["month", "remMessages.thisMonth"],
  ["all", "remMessages.allTime"],
];

const dayIso = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Beirut", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
function windowRange(w: Window): { from?: string; to?: string } {
  const now = new Date();
  if (w === "today") return { from: dayIso(now), to: dayIso(now) };
  if (w === "week") return { from: dayIso(new Date(now.getTime() - 6 * 86_400_000)), to: dayIso(now) };
  if (w === "month") return { from: dayIso(new Date(now.getFullYear(), now.getMonth(), 1)), to: dayIso(now) };
  return {};
}

const relative = (iso: string | null, t: Translate) => {
  if (!iso) return "";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return t("remMessages.justNow");
  if (s < 3600) return fill(t("remMessages.minAgo"), { n: Math.floor(s / 60) });
  if (s < 86_400) return fill(t("remMessages.hAgo"), { n: Math.floor(s / 3600) });
  return formatDateBeirut(iso);
};

interface Props {
  enabled: boolean;
  connected: boolean;
  anyRuleOn: boolean;
  canSend: boolean;
  status: string;
  onStatus: (s: string) => void;
  /** Changes after a run so the list reloads. */
  runKey: number;
  onConnect: () => void;
  onReminders: () => void;
  onRun: () => void;
}

export function MessagesTable({ enabled, connected, anyRuleOn, canSend, status, onStatus, runKey, onConnect, onReminders, onRun }: Props) {
  const { t } = useTranslation();
  const [kind, setKind] = useState("");
  const [window_, setWindow] = useState<Window>("week");
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const range = useMemo(() => windowRange(window_), [window_]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const list = usePagedList<WhatsAppMessage>({
    path: "/api/whatsapp/messages",
    params: { status, kind, search, from: range.from ?? "", to: range.to ?? "" },
    map: (row) => row as WhatsAppMessage,
    enabled,
  });
  const { reload } = list;

  useEffect(() => {
    if (!enabled) return;
    setUpdatedAt(new Date());
  }, [enabled, list.rows]);

  useEffect(() => {
    if (!enabled || runKey === 0) return;
    void reload();
  }, [enabled, runKey, reload]);

  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (document.visibilityState === "visible") void reload();
    };
    const timer = window.setInterval(tick, 60_000);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [enabled, reload]);

  const retry = async (m: WhatsAppMessage) => {
    try {
      const updated = await retryMessage(m.id);
      list.setRows((rows) => rows.map((r) => (String(r.id) === String(m.id) ? { ...r, ...updated } : r)));
      if (updated.status === "sent") toast.success(t("remMessages.sentAgain"));
      else if (updated.status === "skipped") toast.error(messageReason(updated, t) ?? t("remMessages.stillSkipped"));
      else toast.error(messageReason(updated, t) ?? t("remMessages.failedAgain"));
    } catch (err) {
      toast.error(errorText(err, t("remMessages.retryFailed")));
    }
  };

  const hasFilters = !!status || !!kind || window_ !== "week" || !!q;

  return (
    <div className="space-y-3">
      <ListToolbar
        sticky={false}
        search={{ value: q, onChange: setQ, placeholder: t("remMessages.search") }}
        shown={list.rows.length}
        total={list.total}
        unitLabel={t("remMessages.unit")}
        hasActiveFilters={hasFilters}
        onClear={() => {
          onStatus("");
          setKind("");
          setWindow("week");
          setQ("");
        }}
        trailing={
          <span className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
            <select value={status} onChange={(e) => onStatus(e.target.value)} className={toolbarSelectClass} aria-label={t("common.status")}>
              <option value="">{t("remMessages.anyStatus")}</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(MESSAGE_STATUS_LABEL[s])}
                </option>
              ))}
            </select>
            <select value={kind} onChange={(e) => setKind(e.target.value)} className={toolbarSelectClass} aria-label={t("remMessages.reminder")}>
              {KINDS.map(([value, label]) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ))}
            </select>
            <select value={window_} onChange={(e) => setWindow(e.target.value as Window)} className={toolbarSelectClass} aria-label={t("remMessages.period")}>
              {WINDOWS.map(([value, label]) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ))}
            </select>
            {updatedAt && <span>{fill(t("remMessages.updated"), { when: relative(updatedAt.toISOString(), t) })}</span>}
            <button type="button" onClick={() => void reload()} disabled={list.loading} className="press rounded-md border border-ink-200 px-2 py-1.5 text-ink-500 hover:bg-ink-50 disabled:opacity-50" aria-label={t("remMessages.refresh")} title={t("remMessages.refresh")}>
              <FaSyncAlt />
            </button>
          </span>
        }
      />

      {list.rows.length === 0 && !list.loading ? (
        hasFilters ? (
          <EmptyState icon={FaInbox} title={t("remMessages.noMatch")} action={<Button variant="outline" onClick={() => { onStatus(""); setKind(""); setWindow("all"); setQ(""); }}>{t("common.clearFilters")}</Button>} />
        ) : !connected ? (
          <EmptyState icon={FaWhatsapp} title={t("remMessages.nothingSent")} description={t("remMessages.connectToStart")} action={<Button onClick={onConnect}>{t("remMessages.connect")}</Button>} />
        ) : !anyRuleOn ? (
          <EmptyState icon={FaWhatsapp} title={t("remMessages.nothingSent")} description={t("remMessages.switchOn")} action={<Button onClick={onReminders}>{t("remMessages.openReminders")}</Button>} />
        ) : (
          <EmptyState icon={FaInbox} title={t("remMessages.nothingInWindow")} description={t("remMessages.goOut")} action={canSend ? <Button onClick={onRun}>{t("remTab.sendDue")}</Button> : undefined} />
        )
      ) : (
        <div className="overflow-x-auto rounded-lg border border-ink-200 bg-card">
          <table className="table-cards w-full text-sm">
            <thead className="border-b border-ink-200 text-start text-[13px] text-ink-500">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t("remTab.when")}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t("remMessages.to")}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t("remTpl.message")}</th>
                <th className="hidden px-4 py-2.5 text-start font-medium md:table-cell">{t("common.language")}</th>
                <th className="px-4 py-2.5 text-start font-medium">
                  <span className="inline-flex items-center gap-1">
                    {t("common.status")}
                    <Popover>
                      <PopoverTrigger asChild>
                        <button type="button" className="text-ink-400 hover:text-ink-700" aria-label={t("remMessages.whatMean")}>
                          <FaQuestionCircle />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-80 space-y-2 text-xs">
                        {STATUSES.map((s) => (
                          <div key={s} className="flex gap-2">
                            <Badge tone={MESSAGE_STATUS_TONE[s]} size="sm">
                              {t(MESSAGE_STATUS_LABEL[s])}
                            </Badge>
                            <span className="text-ink-600">{t(MESSAGE_STATUS_MEANING[s])}</span>
                          </div>
                        ))}
                      </PopoverContent>
                    </Popover>
                  </span>
                </th>
                <th className="px-4 py-2.5 text-end font-medium">
                  <span className="sr-only">{t("remMessages.action")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {list.rows.map((m) => {
                const reason = messageReason(m, t);
                const when = m.sent_at ?? m.scheduled_for ?? m.created_at;
                const latest = m.read_at ?? m.delivered_at ?? m.sent_at ?? m.failed_at ?? null;
                const kindKey = KIND_SHORT[m.kind];
                return (
                  <tr key={String(m.id)} className="align-top">
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-ink-700">{formatDateBeirut(when)}</td>
                    <td className="card-title px-4 py-2.5">
                      <div className="flex items-center gap-1.5 font-medium text-ink-900">
                        {m.recipient_kind === "staff" && <FaUserMd className="text-ink-400" aria-label={t("remMessages.staff")} />}
                        {m.patient_id ? (
                          <Link href={`/admin/patients?patient=${m.patient_id}`} className="hover:underline">
                            {m.to_name ?? t("auth.rolePatient")}
                          </Link>
                        ) : (
                          m.to_name ?? "—"
                        )}
                      </div>
                      <div className="text-xs tabular-nums text-ink-500" dir="ltr">
                        {m.channel === "email" ? (
                          <span className="inline-flex items-center gap-1">
                            <FaEnvelope className="text-ink-400" aria-hidden /> {m.to_email ?? t("remMessages.noEmail")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <FaWhatsapp className="text-ink-400" aria-hidden /> {m.to_phone ? `+${m.to_phone}` : t("remMessages.noNumber")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-ink-800">
                      {m.kind === "custom" && m.custom_reminder_name ? m.custom_reminder_name : kindKey ? t(kindKey) : m.kind}
                      {m.appointment_date && (
                        <Link href={`/admin/appointments?date=${m.appointment_date}`} className="block text-xs text-brand-700 hover:underline">
                          {fill(t("remMessages.appointmentOn"), { date: formatDateBeirut(m.appointment_date) })}
                        </Link>
                      )}
                      {m.invoice_number && m.patient_id && (
                        <Link href={`/admin/billing/patient/${m.patient_id}?bill=${m.invoice_id}`} className="block text-xs text-brand-700 hover:underline">
                          {fill(t("remMessages.invoice"), { number: m.invoice_number })}
                        </Link>
                      )}
                    </td>
                    <td className="hidden px-4 py-2.5 md:table-cell">
                      {m.language && <span className="text-ink-600">{LANGUAGE_WORD[m.language] ? t(LANGUAGE_WORD[m.language]) : m.language}</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={MESSAGE_STATUS_TONE[m.status]} size="sm">
                        {t(MESSAGE_STATUS_LABEL[m.status])}
                      </Badge>
                      {latest && m.status !== "failed" && m.status !== "skipped" && <div className="mt-0.5 text-xs text-ink-500">{relative(latest, t)}</div>}
                      {reason && <div className="mt-0.5 max-w-xs text-xs text-ink-600">{reason}</div>}
                    </td>
                    <td className="px-4 py-2.5 text-end">
                      {canSend && m.status === "failed" && (
                        <Button size="sm" variant="outline" onClick={() => void retry(m)}>
                          {t("remMessages.retry")}
                        </Button>
                      )}
                      {canSend && m.status === "skipped" && m.skip_reason !== "opted_out" && m.skip_reason !== "too_late" && m.skip_reason !== "bad_phone" && (
                        <Button size="sm" variant="outline" onClick={() => void retry(m)}>
                          {t("remMessages.retry")}
                        </Button>
                      )}
                      {m.status === "skipped" && m.skip_reason === "bad_phone" && m.patient_id && (
                        <Link href={`/admin/patients?patient=${m.patient_id}`} className="text-xs font-medium text-brand-700 hover:underline">
                          {t("remMessages.fixNumber")}
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <ShowMore shown={list.rows.length} total={list.total} loading={list.loadingMore} onClick={list.loadMore} />
    </div>
  );
}
