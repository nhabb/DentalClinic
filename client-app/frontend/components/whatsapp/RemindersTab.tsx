"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FaChevronDown, FaPlus, FaTrash } from "react-icons/fa";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { Switch } from "@/components/ui/Switch";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { DEFAULT_TREATMENTS } from "@/lib/api/clinic-lists";
import { cn, formatDateBeirut } from "@/lib/utils";
import { useClinicIdentity } from "@/lib/clinic";
import { errorText } from "@/lib/api/request";
import { usePermissions } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";
import { PlanLockNotice } from "@/components/ui/AdminScreenGuard";
import {
  createCustomReminder,
  deleteCustomReminder,
  fetchRuleVocabulary,
  refreshTemplates,
  saveRule,
  saveTemplate,
  submitTemplates,
  updateCustomReminder,
  type AudiencePreview,
  type AudienceQuery,
  type Channels,
  type ChatProposal,
  type ConditionItem,
  type CustomReminder,
  type Match,
  type CustomReminderInput,
  type DateField,
  type MessageLanguage,
  type RuleDefinition,
  type RuleLimits,
  type RuleVocabulary,
  type RuleTrigger,
  type TriggerType,
  type RuleInput,
  type RuleKind,
  type RunResult,
  type TemplateKind,
  type WhatsAppRule,
  type WhatsAppTemplate,
} from "@/lib/api/whatsapp";
import type { WhatsAppFile } from "./useWhatsApp";
import { Chips, ConditionBuilder } from "./ConditionBuilder";
import { AudienceCard, ReminderChat } from "./ReminderChat";
import { CHANNEL_WORDS, ChannelPicker } from "./ChannelPicker";
import {
  BODY_MAX,
  CARD_KINDS,
  KIND_DESCRIPTION,
  KIND_RECIPIENTS,
  KIND_TITLE,
  META_STATUS_LABEL,
  META_STATUS_MEANING,
  META_STATUS_TONE,
  PLACEHOLDER_LABEL,
  REJECTION_REASONS,
  RULE_TITLE,
  RULES_OF_CARD,
  DATE_FIELD_TITLE,
  EMPTY_LIMITS,
  TRIGGER_HINT,
  TRIGGER_TITLE,
  fill,
  monthNames,
  weekdayNames,
  paramsOfRule,
  recipientsOfRule,
  renderPreview,
  validateBody,
} from "./whatsapp-words";

/*
 * What goes out, when, in which words: one row per reminder kind in a single
 * list, opening to its on/off switches and timing, who receives it, and the
 * English and Arabic wording with Meta's verdict. Nothing here sends; "Send
 * what is due now" sits above the list and in the header. Whether the number
 * is connected is said once, by the page.
 */

interface Props {
  file: WhatsAppFile;
  canEdit: boolean;
  canSend: boolean;
  running: boolean;
  lastRun: { at: Date; result: RunResult } | null;
  onRun: () => void;
  onTemplates: (t: WhatsAppTemplate[]) => void;
  onTemplate: (t: WhatsAppTemplate) => void;
  onRule: (r: WhatsAppRule) => void;
  onSeeFailed: () => void;
  customReminders: CustomReminder[];
  onCustomReminders: (list: CustomReminder[]) => void;
  /** Re-read templates after a custom reminder is created or removed. */
  onReloadTemplates: () => void;
}

/** A status said with a small coloured dot and a word: calmer than a pill in a list row. */
const DOT_TONE = { leaf: "bg-leaf-500", honey: "bg-honey-500", brick: "bg-brick-500", neutral: "bg-ink-300" } as const;
function StatusDot({ tone, children }: { tone: keyof typeof DOT_TONE; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-600">
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT_TONE[tone])} />
      {children}
    </span>
  );
}

const READY_WORD = { leaf: "remTab.ready.leaf", honey: "remTab.ready.honey", brick: "remTab.ready.brick", neutral: "remTab.ready.neutral" } as const;

/** A sentence with one number in it shown as a tabular figure, wherever the language puts the {hole}. */
function NumberIn({ text, value, hole = "n" }: { text: string; value: number; hole?: string }) {
  const [before, after = ""] = text.split(`{${hole}}`);
  return (
    <>
      {before}
      <span className="tabular-nums">{value}</span>
      {after}
    </>
  );
}

/** One part of an open reminder: its label beside it on a wide screen, above it on a phone. */
function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
      <h4 className="text-[13px] font-medium text-ink-500 sm:pt-1">{label}</h4>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** A part of the reminder form: a sentence-case heading over a hairline. */
function FormPart({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t border-ink-200 pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <h4 className="text-sm font-semibold text-ink-900">{title}</h4>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function RemindersTab({ file, canEdit, canSend, running, lastRun, onRun, onTemplates, onTemplate, onRule, onSeeFailed, customReminders, onCustomReminders, onReloadTemplates }: Props) {
  const { t } = useTranslation();
  const connected = file.connection.status === "connected";
  const drafts = file.templates.filter((t) => t.meta_status === "draft" || t.meta_status === "rejected");
  const pending = file.templates.filter((t) => t.meta_status === "pending");
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [open, setOpen] = useState<TemplateKind | null>(() => (file.rules.some((r) => r.enabled) ? null : "appointment_reminder"));
  const [editing, setEditing] = useState<CustomReminder | "new" | null>(null);

  const submitAll = async () => {
    setSubmitting(true);
    try {
      const r = await submitTemplates();
      onTemplates(r.templates);
      const refused = r.results.filter((x) => !x.ok);
      if (refused.length === 0) toast.success(r.results.length === 1 ? t("remTab.submittedOne") : fill(t("remTab.submittedMany"), { n: r.results.length }));
      else {
        const reason = refused[0].message ?? "";
        toast.error(refused.length === 1 ? fill(t("remTab.refusedOne"), { reason }) : fill(t("remTab.refusedMany"), { n: refused.length, reason }));
      }
    } catch (err) {
      toast.error(errorText(err, t("remTab.submitFailed")));
    } finally {
      setSubmitting(false);
    }
  };

  const check = async () => {
    setChecking(true);
    try {
      const before = new Map(file.templates.map((t) => [String(t.id), t.meta_status]));
      const templates = await refreshTemplates();
      onTemplates(templates);
      for (const tpl of templates) {
        const was = before.get(String(tpl.id));
        const words = { kind: t(KIND_TITLE[tpl.kind]), language: t(tpl.language === "ar" ? "remLang.arabic" : "remLang.english") };
        if (was === "pending" && tpl.meta_status === "approved") toast.success(fill(t("remTab.approvedToast"), words));
        if (was === "pending" && tpl.meta_status === "rejected") toast.error(tpl.meta_reason ? fill(t("remTab.rejectedReason"), { ...words, reason: tpl.meta_reason }) : fill(t("remTab.rejectedToast"), words));
      }
    } catch (err) {
      toast.error(errorText(err, t("remTab.checkFailed")));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 text-sm text-ink-600">
          {t("remTab.intro")}
          {lastRun && (
            <>
              {" "}
              <NumberIn text={fill(t("remTab.lastRun"), { date: formatDateBeirut(lastRun.at.toISOString()) })} hole="sent" value={lastRun.result.sent} />
              {lastRun.result.failed > 0 && (
                <>
                  {t("remTab.comma")}{" "}
                  <button type="button" className="font-medium text-brand-700 hover:underline" onClick={onSeeFailed}>
                    {fill(t("remTab.runFailed"), { n: lastRun.result.failed })}
                  </button>
                </>
              )}
              {lastRun.result.skipped > 0 && `${t("remTab.comma")} ${fill(t("remTab.runSkipped"), { n: lastRun.result.skipped })}`}.
            </>
          )}
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {canEdit && (
            <Button size="sm" variant="outline" onClick={() => setEditing("new")}>
              <FaPlus className="me-2" /> {t("remTab.add")}
            </Button>
          )}
          {canSend && (
            <Button size="sm" onClick={onRun} disabled={running || !connected} title={t("remTab.sendDueTitle")}>
              {running ? t("auth.sending") : t("remTab.sendDue")}
            </Button>
          )}
        </div>
      </div>

      {canEdit && (drafts.length > 0 || pending.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-ink-200 py-2.5 text-sm text-ink-600">
          {drafts.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>
                <NumberIn text={t(drafts.length === 1 ? "remTab.draftsOne" : "remTab.draftsMany")} value={drafts.length} />
              </span>
              <Button size="sm" variant="outline" onClick={() => void submitAll()} disabled={submitting || !connected} title={connected ? undefined : t("remTab.connectFirst")}>
                {submitting ? t("remTab.submitting") : t("remTab.submitAll")}
              </Button>
            </span>
          )}
          {pending.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>
                <NumberIn text={t("remTab.pending")} value={pending.length} />
              </span>
              <Button size="sm" variant="ghost" onClick={() => void check()} disabled={checking}>
                {checking ? t("remTab.checking") : t("remTab.checkNow")}
              </Button>
            </span>
          )}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold text-ink-900">{t("remTab.standard")}</h2>
        <div className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-card">
          {CARD_KINDS.map((kind) => (
            <ReminderKindCard
              key={kind}
              kind={kind}
              rules={file.rules.filter((r) => RULES_OF_CARD[kind].includes(r.kind))}
              templates={file.templates.filter((t) => t.kind === kind && t.custom_reminder_id == null)}
              connected={connected}
              canEdit={canEdit}
              open={open === kind}
              onToggle={() => setOpen((o) => (o === kind ? null : kind))}
              onRule={onRule}
              onTemplate={onTemplate}
              onTemplates={onTemplates}
            />
          ))}
        </div>
      </section>

      <CustomRemindersSection
        reminders={customReminders}
        templates={file.templates.filter((t) => t.custom_reminder_id != null)}
        connected={connected}
        canEdit={canEdit}
        onChange={onCustomReminders}
        onTemplate={onTemplate}
        onTemplates={onTemplates}
        onReloadTemplates={onReloadTemplates}
        editing={editing}
        onEdit={setEditing}
      />
    </div>
  );
}

// ── The clinic's own reminders ────────────────────────────────────────────

const UNITS = [
  ["days", 1],
  ["weeks", 7],
  ["months", 30],
] as const;
type Unit = (typeof UNITS)[number][0];
const UNIT_WORD: Record<Unit, string> = { days: "remUnit.days", weeks: "remUnit.weeks", months: "remUnit.months" };

/** "7 days" / "2 weeks" / "6 months" from a number of days. */
function splitDelay(days: number): { amount: number; unit: Unit } {
  if (days % 30 === 0 && days >= 30) return { amount: days / 30, unit: "months" };
  if (days % 7 === 0 && days >= 7) return { amount: days / 7, unit: "weeks" };
  return { amount: days, unit: "days" };
}

function CustomRemindersSection({
  reminders,
  templates,
  connected,
  canEdit,
  onChange,
  onTemplate,
  onTemplates,
  onReloadTemplates,
  editing,
  onEdit,
}: {
  reminders: CustomReminder[];
  templates: WhatsAppTemplate[];
  connected: boolean;
  canEdit: boolean;
  onChange: (list: CustomReminder[]) => void;
  onTemplate: (t: WhatsAppTemplate) => void;
  onTemplates: (t: WhatsAppTemplate[]) => void;
  onReloadTemplates: () => void;
  /** The reminder being edited, "new" for one being added (the + button is in the bar above). */
  editing: CustomReminder | "new" | null;
  onEdit: (e: CustomReminder | "new" | null) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<string | null>(null);

  const remove = async (r: CustomReminder) => {
    if (!window.confirm(fill(t("remTab.removeConfirm"), { name: r.name }))) return;
    try {
      await deleteCustomReminder(r.id);
      onChange(reminders.filter((x) => String(x.id) !== String(r.id)));
      onReloadTemplates();
      toast.success(t("remTab.removed"));
    } catch (err) {
      toast.error(errorText(err, t("remTab.removeFailed")));
    }
  };

  const toggle = async (r: CustomReminder, enabled: boolean) => {
    onChange(reminders.map((x) => (String(x.id) === String(r.id) ? { ...x, enabled } : x)));
    try {
      const saved = await updateCustomReminder(r.id, { enabled });
      onChange(reminders.map((x) => (String(x.id) === String(r.id) ? saved : x)));
    } catch (err) {
      onChange(reminders);
      toast.error(errorText(err, t("settings.saveFailed")));
    }
  };

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-[15px] font-semibold text-ink-900">{t("remTab.ownTitle")}</h2>
        <p className="mt-0.5 text-[13px] text-ink-500">{t("remTab.ownIntro")}</p>
      </div>

      {reminders.length === 0 ? (
        <div className="flex flex-wrap items-center gap-3 border-t border-ink-200 pt-3 text-sm text-ink-500">
          <span>{t("remTab.ownEmpty")}</span>
          {canEdit && (
            <Button size="sm" variant="outline" onClick={() => onEdit("new")}>
              {t("remTab.add")}
            </Button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-card">
          {reminders.map((r) => {
            const mine = templates.filter((t) => String(t.custom_reminder_id) === String(r.id));
            const en = mine.find((t) => t.language === "en")?.meta_status;
            const ar = mine.find((t) => t.language === "ar")?.meta_status;
            const ready = !r.enabled
              ? { tone: "neutral" as const, textKey: "remTab.off" }
              : !connected
                ? { tone: "honey" as const, textKey: "remTab.notConnected" }
                : en === "approved" || ar === "approved"
                  ? { tone: "leaf" as const, textKey: en === "approved" && ar === "approved" ? "remTab.bothLanguages" : "remTab.oneLanguage" }
                  : { tone: "brick" as const, textKey: "remTab.noneApproved" };
            const isOpen = open === String(r.id);
            return (
              <div key={String(r.id)}>
                <div className="flex items-start gap-3 px-4 py-3">
                  <Switch checked={r.enabled} onChange={(next) => void toggle(r, next)} disabled={!canEdit} label={r.name} size="sm" />
                  <button type="button" onClick={() => setOpen(isOpen ? null : String(r.id))} className="min-w-0 flex-1 text-start" aria-expanded={isOpen}>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-sm text-ink-800">
                        {r.summary}
                        {r.at_time ? fill(t("remTab.atTime"), { time: r.at_time }) : ""}
                        <span className="text-ink-500"> · {fill(t("remTab.byChannel"), { channel: r.channels === "email" ? t("remChannel.emailLower") : t(CHANNEL_WORDS[r.channels ?? "whatsapp"]) })}</span>
                      </span>
                      <StatusDot tone={r.enabled ? ready.tone : "neutral"}>{t(READY_WORD[r.enabled ? ready.tone : "neutral"])}</StatusDot>
                    </span>
                  </button>
                  {canEdit && (
                    <span className="flex shrink-0 items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => onEdit(r)}>
                        {t("common.edit")}
                      </Button>
                      <button type="button" onClick={() => void remove(r)} className="press rounded-md p-2 text-ink-400 hover:bg-brick-50 hover:text-brick-700" aria-label={fill(t("remTab.removeName"), { name: r.name })}>
                        <FaTrash className="text-xs" />
                      </button>
                    </span>
                  )}
                  <button type="button" onClick={() => setOpen(isOpen ? null : String(r.id))} className="p-1 text-ink-400" aria-label={isOpen ? t("remTab.collapse") : t("remTab.expand")}>
                    <FaChevronDown className={cn("size-3", isOpen && "rotate-180")} aria-hidden />
                  </button>
                </div>
                {isOpen && (
                  <div className="space-y-5 border-t border-ink-100 px-4 py-4">
                    <p className="text-[13px] text-ink-600">{t(ready.textKey)}</p>
                    <DetailRow label={t("remTab.whoReceives")}>
                      <p className="text-sm text-ink-700">{t(recipientsOfRule(r.definition))}</p>
                    </DetailRow>
                    <DetailRow label={t("remTab.wording")}>
                      <TemplateEditor templates={mine} canEdit={canEdit} connected={connected} onTemplate={onTemplate} onTemplates={onTemplates} />
                    </DetailRow>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <CustomReminderModal
          reminder={editing === "new" ? null : editing}
          onClose={() => onEdit(null)}
          onSaved={(saved, created) => {
            onChange(created ? [...reminders, saved] : reminders.map((x) => (String(x.id) === String(saved.id) ? saved : x)));
            if (created) {
              onReloadTemplates();
              setOpen(String(saved.id));
            }
            onEdit(null);
          }}
        />
      )}
    </section>
  );
}

// ── The form: a sentence, or the parts by hand ────────────────────────────

type Span = { amount: number; unit: Unit };
const spanOf = (days: number): Span => splitDelay(Math.max(1, days));
const daysOf = (s: Span) => Math.max(1, Math.round(s.amount)) * (UNITS.find(([u]) => u === s.unit)?.[1] ?? 1);
const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

/** The trigger as the form holds it: every type's fields at once, so switching type keeps what was typed. */
interface TriggerForm {
  type: TriggerType;
  procedure: string;
  after: Span;
  when: "before" | "after";
  apptDays: string;
  sinceVisit: Span;
  repeatVisit: string;
  field: DateField;
  offsetDir: "on" | "before" | "after";
  offsetDays: string;
  overdue: string;
  repeatBill: string;
  month: number;
  day: string;
  weekday: number;
  date: string;
  repeatQuery: string;
}

const CALENDAR: TriggerType[] = ["yearly", "monthly", "weekly", "once"];

function triggerForm(t?: RuleTrigger): TriggerForm {
  const f: TriggerForm = {
    type: "procedure",
    procedure: "",
    after: { amount: 7, unit: "days" },
    when: "before",
    apptDays: "1",
    sinceVisit: { amount: 6, unit: "months" },
    repeatVisit: "",
    field: "birthday",
    offsetDir: "on",
    offsetDays: "7",
    overdue: "3",
    repeatBill: "7",
    month: 1,
    day: "1",
    weekday: 1,
    date: new Date().toISOString().slice(0, 10),
    repeatQuery: "",
  };
  if (!t) return f;
  f.type = t.type;
  switch (t.type) {
    case "procedure":
      f.procedure = t.procedure ?? "";
      f.after = spanOf(t.days_after);
      break;
    case "appointment":
      f.when = t.when;
      f.apptDays = String(t.days);
      break;
    case "since_last_visit":
      f.sinceVisit = spanOf(t.days);
      f.repeatVisit = t.repeat_every_days ? String(t.repeat_every_days) : "";
      break;
    case "date_on_file":
      f.field = t.field;
      f.offsetDir = t.days_offset === 0 ? "on" : t.days_offset < 0 ? "before" : "after";
      f.offsetDays = String(Math.abs(t.days_offset) || 7);
      break;
    case "unpaid_bill":
      f.overdue = String(t.days_overdue);
      f.repeatBill = t.repeat_every_days ? String(t.repeat_every_days) : "";
      break;
    case "yearly":
      f.month = t.month;
      f.day = String(t.day);
      break;
    case "monthly":
      f.day = String(t.day);
      break;
    case "weekly":
      f.weekday = t.weekday;
      break;
    case "once":
      f.date = t.date;
      break;
    case "query":
      f.repeatQuery = t.repeat_every_days ? String(t.repeat_every_days) : "";
      break;
  }
  return f;
}

function triggerOf(f: TriggerForm): RuleTrigger {
  switch (f.type) {
    case "procedure":
      return { type: "procedure", procedure: f.procedure || null, days_after: daysOf(f.after) };
    case "appointment":
      return { type: "appointment", when: f.when, days: Number(f.apptDays) };
    case "since_last_visit":
      return { type: "since_last_visit", days: daysOf(f.sinceVisit), repeat_every_days: numOrNull(f.repeatVisit) };
    case "date_on_file":
      return {
        type: "date_on_file",
        field: f.field,
        days_offset: f.offsetDir === "on" ? 0 : (f.offsetDir === "before" ? -1 : 1) * Number(f.offsetDays),
      };
    case "unpaid_bill":
      return { type: "unpaid_bill", days_overdue: Number(f.overdue), repeat_every_days: numOrNull(f.repeatBill) };
    case "yearly":
      return { type: "yearly", month: f.month, day: Number(f.day) };
    case "monthly":
      return { type: "monthly", day: Number(f.day) };
    case "weekly":
      return { type: "weekly", weekday: f.weekday };
    case "once":
      return { type: "once", date: f.date };
    case "query":
      return { type: "query", repeat_every_days: numOrNull(f.repeatQuery) };
  }
}

function CustomReminderModal({
  reminder,
  onClose,
  onSaved,
}: {
  reminder: CustomReminder | null;
  onClose: () => void;
  onSaved: (saved: CustomReminder, created: boolean) => void;
}) {
  // Describing a reminder to the assistant is the AI's (agent:use); the form is the reminders'.
  const { can, lockedByPlan } = usePermissions();
  const { t, language } = useTranslation();
  const weekdays = weekdayNames(language);
  const weekdaysShort = weekdayNames(language, "short");
  const [name, setName] = useState(reminder?.name ?? "");
  const [trigger, setTrigger] = useState<TriggerForm>(() => triggerForm(reminder?.definition.trigger));
  const [audience, setAudience] = useState<"patients" | "staff">(reminder?.definition.audience ?? "patients");
  const [conditions, setConditions] = useState<ConditionItem[]>(() => reminder?.definition.conditions ?? []);
  const [match, setMatch] = useState<Match>(reminder?.definition.match ?? "all");
  const [audienceQuery, setAudienceQuery] = useState<AudienceQuery | null>(reminder?.definition.audience_query ?? null);
  const [channels, setChannels] = useState<Channels>(reminder?.channels ?? "whatsapp");
  const [audiencePreview, setAudiencePreview] = useState<AudiencePreview | null>(null);
  /** The other reminders of the same wish, added together with the first. */
  const [extras, setExtras] = useState<ChatProposal[]>([]);
  const [vocabulary, setVocabulary] = useState<RuleVocabulary | null>(null);
  // The clinic's own lists (its doctors, the procedure names) for the condition rows.
  useEffect(() => {
    fetchRuleVocabulary()
      .then(setVocabulary)
      .catch(() => setVocabulary({ procedures: [...DEFAULT_TREATMENTS], doctors: [] }));
  }, []);
  const [limits, setLimits] = useState<RuleLimits>(() => ({ ...EMPTY_LIMITS, ...(reminder?.definition.limits ?? {}) }));
  const [atTime, setAtTime] = useState(reminder?.at_time ?? "10:00");
  const [bodyEn, setBodyEn] = useState("");
  const [bodyAr, setBodyAr] = useState("");
  const [draftNote, setDraftNote] = useState<{ tone: "leaf" | "honey"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isCalendar = CALENDAR.includes(trigger.type);
  const effectiveAudience = isCalendar ? audience : "patients";
  const definition: RuleDefinition = {
    trigger: triggerOf(trigger),
    audience: effectiveAudience,
    conditions: effectiveAudience === "staff" ? [] : conditions,
    match,
    audience_query: effectiveAudience === "staff" ? null : audienceQuery,
    limits,
  };
  const params = paramsOfRule(definition);
  const enCheck = bodyEn.trim() ? validateBody(bodyEn, params, t) : {};
  const arCheck = bodyAr.trim() ? validateBody(bodyAr, params, t) : {};
  const setT = (patch: Partial<TriggerForm>) => setTrigger((t) => ({ ...t, ...patch }));
  /** A proposal from the conversation fills the whole form; the admin still reads it and presses Add. */
  const takeProposal = (d: ChatProposal, note: string) => {
    setName(d.name);
    setTrigger(triggerForm(d.definition.trigger));
    setAudience(d.definition.audience);
    setConditions(d.definition.conditions);
    setMatch(d.definition.match ?? "all");
    setLimits({ ...EMPTY_LIMITS, ...d.definition.limits });
    setAtTime(d.at_time);
    setBodyEn(d.body_en);
    setBodyAr(d.body_ar);
    if (d.audience) {
      setAudienceQuery({ ref: d.audience.ref, summary: d.audience.summary, steps: d.audience.steps });
      setAudiencePreview({ count: d.audience.count, sample: d.audience.sample });
    } else {
      setAudienceQuery(null);
      setAudiencePreview(null);
    }
    setExtras(d.extra ?? []);
    const more = d.extra?.length ? ` ${fill(t("remForm.alsoAdded"), { list: d.extra.map((e) => e.summary).join("; ") })}` : "";
    setDraftNote(
      d.unsupported
        ? { tone: "honey", text: `${d.unsupported} ${fill(t("remForm.filledIn"), { summary: d.summary })}${more}` }
        : { tone: "leaf", text: `${note} ${fill(t("remForm.filledInAs"), { summary: d.summary })}${more} ${t("remForm.checkThenAdd")}` },
    );
  };

  const save = async () => {
    setError("");
    if (!name.trim()) return setError(t("remForm.nameRequired"));
    if (enCheck.error) return setError(fill(t("remForm.enError"), { error: enCheck.error }));
    if (arCheck.error) return setError(fill(t("remForm.arError"), { error: arCheck.error }));
    const input: CustomReminderInput = { name: name.trim(), definition, at_time: atTime || "10:00", channels };
    setSaving(true);
    try {
      const saved = reminder
        ? await updateCustomReminder(reminder.id, input)
        : await createCustomReminder({
            ...input,
            enabled: true,
            ...(bodyEn.trim() ? { body_en: bodyEn.trim() } : {}),
            ...(bodyAr.trim() ? { body_ar: bodyAr.trim() } : {}),
          });
      if (reminder && saved.wording_reset) toast.info(t("remForm.wordingReset"));
      // The other reminders of the same wish, each its own rule.
      let added = 0;
      for (const e of reminder ? [] : extras) {
        try {
          const extraSaved = await createCustomReminder({
            name: e.name,
            definition: e.definition,
            at_time: e.at_time,
            enabled: true,
            body_en: e.body_en,
            body_ar: e.body_ar,
          });
          onSaved(extraSaved, true);
          added += 1;
        } catch (err) {
          toast.error(errorText(err, fill(t("remForm.addFailed"), { name: e.name })));
        }
      }
      toast.success(reminder ? t("remForm.saved") : added > 0 ? fill(t("remForm.addedMany"), { n: added + 1 }) : t("remForm.added"));
      onSaved(saved, !reminder);
    } catch (err) {
      setError(errorText(err, t("remForm.saveFailed")));
    } finally {
      setSaving(false);
    }
  };

  const placeholderHint = params.map((p, i) => `{{${i + 1}}} ${PLACEHOLDER_LABEL[p] ? t(PLACEHOLDER_LABEL[p]).toLowerCase() : p}`).join(" · ");
  const num = (v: string | number, min: number, max: number, onChange: (s: string) => void, width = "w-20") => (
    <input type="number" min={min} max={max} value={v} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, width)} />
  );
  const span = (s: Span, onChange: (s: Span) => void) => (
    <span className="inline-flex items-center gap-2">
      {num(s.amount, 1, 999, (v) => onChange({ ...s, amount: Number(v) }))}
      <select value={s.unit} onChange={(e) => onChange({ ...s, unit: e.target.value as Unit })} className={cn(inputClass, "w-28")}>
        {UNITS.map(([u]) => (
          <option key={u} value={u}>
            {t(UNIT_WORD[u])}
          </option>
        ))}
      </select>
    </span>
  );
  const row = (children: React.ReactNode) => <div className="flex flex-wrap items-center gap-2 text-sm text-ink-700">{children}</div>;

  return (
    <Modal
      isOpen
      onClose={() => !saving && onClose()}
      title={reminder ? t("remForm.editTitle") : t("remTab.add")}
      description={reminder ? t("remForm.editDescription") : t("remForm.addDescription")}
      maxWidth="max-w-2xl"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? t("common.saving") : reminder ? t("common.save") : t("remForm.addButton")}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {!reminder && (
          <>
            {can("agent:use") ? (
              <ReminderChat onProposal={takeProposal} />
            ) : lockedByPlan("agent:use") ? (
              <PlanLockNotice permission="agent:use" />
            ) : null}
            {draftNote && (
              <p className={cn("rounded-lg border px-3 py-2 text-[13px]", draftNote.tone === "leaf" ? "border-ink-200 bg-ink-50 text-ink-700" : "border-honey-200 bg-honey-50 text-honey-800")}>{draftNote.text}</p>
            )}
          </>
        )}

        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <FormField label={t("roles.name")} required hint={t("remForm.nameHint")}>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </FormField>
          <FormField label={t("remForm.sendBy")}>
            <div className="pt-1.5">
              <ChannelPicker value={channels} onChange={setChannels} size="md" />
            </div>
          </FormField>
        </div>

        <FormPart
          title={t("remTab.when")}
          aside={
            <select value={trigger.type} onChange={(e) => setT({ type: e.target.value as TriggerType })} className={cn(inputClass, "max-w-xs")} aria-label={t("remForm.whenLabel")}>
              {(Object.keys(TRIGGER_TITLE) as TriggerType[]).map((type) => (
                <option key={type} value={type}>
                  {t(TRIGGER_TITLE[type])}
                </option>
              ))}
            </select>
          }
        >
          <p className="text-[13px] text-ink-500">{t(TRIGGER_HINT[trigger.type])}</p>
          {trigger.type === "procedure" &&
            row(
              <>
                {span(trigger.after, (after) => setT({ after }))}
                <span>{t("remForm.after")}</span>
                <select value={trigger.procedure} onChange={(e) => setT({ procedure: e.target.value })} className={cn(inputClass, "max-w-xs")}>
                  <option value="">{t("remForm.anyProcedure")}</option>
                  {[
                    // The clinic's treatments, and the one this rule names if it was renamed since.
                    ...new Set([...(vocabulary?.procedures ?? DEFAULT_TREATMENTS), ...(trigger.procedure ? [trigger.procedure] : [])]),
                  ].map((p) => (
                    <option key={p} value={p}>
                      {fill(t("remForm.everyProcedure"), { procedure: p.toLowerCase() })}
                    </option>
                  ))}
                </select>
              </>,
            )}
          {trigger.type === "appointment" &&
            row(
              <>
                {num(trigger.apptDays, 0, 365, (apptDays) => setT({ apptDays }))}
                <span>{t("remForm.days")}</span>
                <select value={trigger.when} onChange={(e) => setT({ when: e.target.value as "before" | "after" })} className={cn(inputClass, "w-40")}>
                  <option value="before">{t("remForm.beforeAppointment")}</option>
                  <option value="after">{t("remForm.afterVisit")}</option>
                </select>
              </>,
            )}
          {trigger.type === "since_last_visit" &&
            row(
              <>
                {span(trigger.sinceVisit, (sinceVisit) => setT({ sinceVisit }))}
                <span>{t("remForm.afterLastVisit")}</span>
                {num(trigger.repeatVisit, 1, 365, (repeatVisit) => setT({ repeatVisit }))}
                <span>{t("remForm.daysOnce")}</span>
              </>,
            )}
          {trigger.type === "date_on_file" &&
            row(
              <>
                <select value={trigger.offsetDir} onChange={(e) => setT({ offsetDir: e.target.value as TriggerForm["offsetDir"] })} className={cn(inputClass, "w-28")}>
                  <option value="on">{t("remForm.optOn")}</option>
                  <option value="before">{t("remForm.optBefore")}</option>
                  <option value="after">{t("remForm.optAfter")}</option>
                </select>
                {trigger.offsetDir !== "on" && (
                  <>
                    {num(trigger.offsetDays, 1, 60, (offsetDays) => setT({ offsetDays }))}
                    <span>{trigger.offsetDir === "before" ? t("remForm.daysBefore") : t("remForm.daysAfter")}</span>
                  </>
                )}
                <select value={trigger.field} onChange={(e) => setT({ field: e.target.value as DateField })} className={cn(inputClass, "w-44")}>
                  {(Object.keys(DATE_FIELD_TITLE) as DateField[]).map((d) => (
                    <option key={d} value={d}>
                      {t(DATE_FIELD_TITLE[d])}
                    </option>
                  ))}
                </select>
                <span>{t("remForm.everyYear")}</span>
              </>,
            )}
          {trigger.type === "unpaid_bill" &&
            row(
              <>
                <span>{t("remForm.invoiceIs")}</span>
                {num(trigger.overdue, 0, 365, (overdue) => setT({ overdue }))}
                <span>{t("remForm.daysOverdueAgain")}</span>
                {num(trigger.repeatBill, 1, 365, (repeatBill) => setT({ repeatBill }))}
                <span>{t("remForm.daysOnce")}</span>
              </>,
            )}
          {trigger.type === "yearly" &&
            row(
              <>
                <span>{t("remForm.everyYearOn")}</span>
                {num(trigger.day, 1, 31, (day) => setT({ day }))}
                <select value={trigger.month} onChange={(e) => setT({ month: Number(e.target.value) })} className={cn(inputClass, "w-36")}>
                  {monthNames(language).map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </>,
            )}
          {trigger.type === "monthly" &&
            row(
              <>
                <span>{t("remForm.onDay")}</span>
                {num(trigger.day, 1, 28, (day) => setT({ day }))}
                <span>{t("remForm.ofEveryMonth")}</span>
              </>,
            )}
          {trigger.type === "weekly" &&
            row(
              <>
                <span>{t("remForm.every")}</span>
                <select value={trigger.weekday} onChange={(e) => setT({ weekday: Number(e.target.value) })} className={cn(inputClass, "w-36")}>
                  {weekdays.map((w, i) => (
                    <option key={w} value={i}>
                      {w}
                    </option>
                  ))}
                </select>
              </>,
            )}
          {trigger.type === "once" &&
            row(
              <>
                <span>{t("remForm.onceOn")}</span>
                <input type="date" value={trigger.date} onChange={(e) => setT({ date: e.target.value })} className={cn(inputClass, "w-44")} />
              </>,
            )}
          {trigger.type === "query" &&
            row(
              <>
                <span>{audienceQuery ? t("remForm.queryDue") : t("remForm.queryDueUnwritten")}</span>
                {num(trigger.repeatQuery, 1, 365, (repeatQuery) => setT({ repeatQuery }))}
                <span>{t("remForm.daysOncePerRecord")}</span>
              </>,
            )}
          {row(
            <>
              <span>{t("remForm.at")}</span>
              <input type="time" value={atTime} onChange={(e) => setAtTime(e.target.value)} className={cn(inputClass, "w-32")} />
              <span className="text-ink-500">{t("remForm.clinicTime")}</span>
            </>,
          )}
        </FormPart>

        <FormPart
          title={t("remForm.who")}
          aside={
            isCalendar ? (
              <select value={audience} onChange={(e) => setAudience(e.target.value as "patients" | "staff")} className={cn(inputClass, "max-w-xs")} aria-label={t("remTab.whoReceives")}>
                <option value="patients">{t("nav.patients")}</option>
                <option value="staff">{t("remForm.doctors")}</option>
              </select>
            ) : (
              <span className="text-sm text-ink-600">{t("remForm.concerned")}</span>
            )
          }
        >
          {effectiveAudience === "staff" ? (
            <p className="text-[13px] text-ink-500">{t("remKind.recipients.staff_daily")}</p>
          ) : (
            <>
              {audienceQuery ? (
                <>
                  <AudienceCard
                    audience={audienceQuery}
                    preview={audiencePreview}
                    onClear={() => {
                      setAudienceQuery(null);
                      setAudiencePreview(null);
                    }}
                  />
                  {conditions.length > 0 && (
                    <>
                      <p className="text-[13px] text-ink-500">{t("remForm.alsoMatch")}</p>
                      <ConditionBuilder value={conditions} match={match} onChange={setConditions} onMatch={setMatch} vocabulary={vocabulary} />
                    </>
                  )}
                </>
              ) : (
                <ConditionBuilder value={conditions} match={match} onChange={setConditions} onMatch={setMatch} vocabulary={vocabulary} />
              )}
            </>
          )}
        </FormPart>

        <FormPart title={t("remForm.limits")}>
          {row(
            <>
              <span>{t("remForm.onlyOn")}</span>
              <Chips options={weekdays.map((w, i) => [i, w] as [number, string])} value={limits.send_weekdays} onChange={(v) => setLimits({ ...limits, send_weekdays: v })} label={(d) => weekdaysShort[d]} />
              <span className="text-ink-500">{t("remForm.anyDay")}</span>
            </>,
          )}
          {row(
            <>
              <span>{t("remForm.liveFrom")}</span>
              <input type="date" value={limits.active_from ?? ""} onChange={(e) => setLimits({ ...limits, active_from: e.target.value || null })} className={cn(inputClass, "w-44")} />
              <span>{t("remForm.until")}</span>
              <input type="date" value={limits.active_until ?? ""} onChange={(e) => setLimits({ ...limits, active_until: e.target.value || null })} className={cn(inputClass, "w-44")} />
              <span className="text-ink-500">{t("remForm.always")}</span>
            </>,
          )}
          {row(
            <>
              <span>{t("remForm.atMost")}</span>
              {num(limits.max_per_run ?? "", 1, 500, (v) => setLimits({ ...limits, max_per_run: numOrNull(v) }))}
              <span>{t("remForm.perRunHint")}</span>
            </>,
          )}
        </FormPart>

        {!reminder && (
          <FormPart title={t("remTab.wording")}>
            <p className="text-[13px] text-ink-500">{fill(t("remForm.wordingHint"), { list: placeholderHint })}</p>
            <FormField label={t("remLang.english")} error={enCheck.error} hint={enCheck.warning}>
              <textarea value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} rows={3} className={cn(inputClass, "resize-y", enCheck.error && "border-brick-400")} maxLength={BODY_MAX} />
            </FormField>
            <FormField label={t("remLang.arabic")} error={arCheck.error} hint={arCheck.warning}>
              <textarea value={bodyAr} onChange={(e) => setBodyAr(e.target.value)} rows={3} dir="rtl" className={cn(inputClass, "resize-y", arCheck.error && "border-brick-400")} maxLength={BODY_MAX} />
            </FormField>
          </FormPart>
        )}

        {error && <p className="rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-sm text-brick-800">{error}</p>}
      </div>
    </Modal>
  );
}

// ── One reminder kind ─────────────────────────────────────────────────────

function readiness(rules: WhatsAppRule[], templates: WhatsAppTemplate[], connected: boolean) {
  const on = rules.some((r) => r.enabled);
  const en = templates.find((t) => t.language === "en")?.meta_status;
  const ar = templates.find((t) => t.language === "ar")?.meta_status;
  if (!on) return { tone: "neutral" as const, textKey: "remTab.off" };
  if (!connected) return { tone: "honey" as const, textKey: "remTab.notConnected" };
  if (en === "approved" && ar === "approved") return { tone: "leaf" as const, textKey: "remTab.bothLanguages" };
  if (en === "approved") return { tone: "honey" as const, textKey: ar === "pending" ? "remTab.arPending" : "remTab.arNotApproved" };
  if (ar === "approved") return { tone: "honey" as const, textKey: en === "pending" ? "remTab.enPending" : "remTab.enNotApproved" };
  return { tone: "brick" as const, textKey: "remTab.noneApproved" };
}

function ReminderKindCard({
  kind,
  rules,
  templates,
  connected,
  canEdit,
  open,
  onToggle,
  onRule,
  onTemplate,
  onTemplates,
}: {
  kind: TemplateKind;
  rules: WhatsAppRule[];
  templates: WhatsAppTemplate[];
  connected: boolean;
  canEdit: boolean;
  open: boolean;
  onToggle: () => void;
  onRule: (r: WhatsAppRule) => void;
  onTemplate: (t: WhatsAppTemplate) => void;
  onTemplates: (t: WhatsAppTemplate[]) => void;
}) {
  const { t } = useTranslation();
  const ready = readiness(rules, templates, connected);
  const anyOn = rules.some((r) => r.enabled);
  const summary = rules
    .filter((r) => r.enabled)
    .map((r) => (r.at_time ? fill(t("remTab.ruleAt"), { rule: t(RULE_TITLE[r.kind]), time: r.at_time }) : t(RULE_TITLE[r.kind])))
    .join(" · ");

  return (
    <div>
      <button type="button" onClick={onToggle} className="flex w-full items-start gap-3 px-4 py-3 text-start hover:bg-ink-50/60" aria-expanded={open}>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-medium text-ink-900">{t(KIND_TITLE[kind])}</span>
            <StatusDot tone={anyOn ? ready.tone : "neutral"}>{t(READY_WORD[anyOn ? ready.tone : "neutral"])}</StatusDot>
          </span>
          <span className="mt-0.5 block text-[13px] text-ink-500">{open ? t(KIND_DESCRIPTION[kind]) : summary || t(KIND_DESCRIPTION[kind])}</span>
        </span>
        <FaChevronDown className={cn("mt-1 size-3 shrink-0 text-ink-400", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="space-y-5 border-t border-ink-100 px-4 py-4">
          {anyOn && <p className="text-[13px] text-ink-600">{t(ready.textKey)}</p>}

          <DetailRow label={t("remTab.when")}>
            <div className="divide-y divide-ink-100">
              {rules.map((r) => (
                <RuleRow key={r.kind} rule={r} canEdit={canEdit} onRule={onRule} />
              ))}
            </div>
          </DetailRow>

          <DetailRow label={t("remTab.whoReceives")}>
            <p className="text-sm text-ink-700">{t(KIND_RECIPIENTS[kind])}</p>
          </DetailRow>

          <DetailRow label={t("remTab.wording")}>
            <TemplateEditor templates={templates} canEdit={canEdit} connected={connected} onTemplate={onTemplate} onTemplates={onTemplates} />
          </DetailRow>
        </div>
      )}
    </div>
  );
}

// ── A rule: switch + timing ───────────────────────────────────────────────

function RuleRow({ rule, canEdit, onRule }: { rule: WhatsAppRule; canEdit: boolean; onRule: (r: WhatsAppRule) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<RuleInput>({});
  const [saving, setSaving] = useState(false);
  const dirty = Object.keys(draft).length > 0;
  const v = <K extends keyof RuleInput>(k: K, fallback: RuleInput[K]) => (draft[k] !== undefined ? draft[k] : fallback) as RuleInput[K];

  const apply = async (input: RuleInput, optimistic?: Partial<WhatsAppRule>) => {
    const before = rule;
    if (optimistic) onRule({ ...rule, ...optimistic });
    setSaving(true);
    try {
      const saved = await saveRule(rule.kind, input);
      onRule(saved);
      setDraft({});
      if (input.enabled !== undefined && Object.keys(input).length === 1) toast.success(fill(t(input.enabled ? "remRule.on" : "remRule.off"), { rule: t(RULE_TITLE[rule.kind]) }));
      else toast.success(t("settings.saved"));
    } catch (err) {
      onRule(before);
      toast.error(errorText(err, t("settings.saveFailed")));
    } finally {
      setSaving(false);
    }
  };

  const uses = (f: string) => rule.fields.includes(f);
  const num = (k: "days_after_due" | "repeat_every_days" | "months_since_visit" | "max_per_run", min: number, max: number, width = "w-20") => (
    <input
      type="number"
      min={min}
      max={max}
      value={v(k, rule[k] ?? undefined) ?? ""}
      onChange={(e) => setDraft((d) => ({ ...d, [k]: Number(e.target.value) }))}
      className={cn(inputClass, "h-9 px-2 text-center", width)}
      disabled={!canEdit}
    />
  );
  const time = (
    <input
      type="time"
      value={v("at_time", rule.at_time ?? "") ?? ""}
      onChange={(e) => setDraft((d) => ({ ...d, at_time: e.target.value }))}
      className={cn(inputClass, "h-9 w-28 px-2")}
      disabled={!canEdit}
    />
  );

  return (
    <div className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <Switch checked={rule.enabled} onChange={(next) => void apply({ enabled: next }, { enabled: next })} disabled={!canEdit || saving} label={t(RULE_TITLE[rule.kind])} size="sm" />
      <ChannelPicker value={rule.channels ?? "whatsapp"} onChange={(channels) => void apply({ channels }, { channels })} disabled={!canEdit || saving} />
      <div className="flex flex-1 flex-wrap items-center gap-2 text-sm text-ink-700">
        {rule.kind === "booking_confirmation" && <span className="text-ink-500">{t("remRule.rightAway")}</span>}
        {(rule.kind === "appointment_day_before" || rule.kind === "appointment_morning_of" || rule.kind === "staff_daily") && uses("at_time") && (
          <>
            <span>{t("remForm.at")}</span>
            {time}
            <span className="text-xs text-ink-500">{t("remForm.clinicTime")}</span>
          </>
        )}
        {rule.kind === "unpaid_bill" && (
          <>
            <span>{t("remRule.firstReminder")}</span>
            {num("days_after_due", 0, 60)}
            <span>{t("remRule.daysAfterDue")}</span>
            {num("repeat_every_days", 1, 365)}
            <span>{t("remRule.daysAt")}</span>
            {time}
          </>
        )}
        {rule.kind === "recall" && (
          <>
            <span>{t("remRule.noVisitFor")}</span>
            {num("months_since_visit", 1, 36)}
            <span>{t("remRule.monthsAt")}</span>
            {time}
            <span>{t("remRule.againAfter")}</span>
            {num("repeat_every_days", 1, 365)}
            <span>{t("remRule.daysAtMost")}</span>
            {num("max_per_run", 1, 500)}
            <span>{t("remRule.perRun")}</span>
          </>
        )}
      </div>
      {dirty && canEdit && (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setDraft({})} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button size="sm" onClick={() => void apply(draft)} disabled={saving}>
            {saving ? t("common.saving") : t("common.save")}
          </Button>
        </div>
      )}
    </div>
  );
}

// ── Wording in two languages, with Meta's verdict ─────────────────────────

function TemplateEditor({
  templates,
  canEdit,
  connected,
  onTemplate,
  onTemplates,
}: {
  templates: WhatsAppTemplate[];
  canEdit: boolean;
  connected: boolean;
  onTemplate: (t: WhatsAppTemplate) => void;
  onTemplates: (t: WhatsAppTemplate[]) => void;
}) {
  const { t } = useTranslation();
  const [language, setLanguage] = useState<MessageLanguage>("en");
  const current = templates.find((x) => x.language === language);
  const items = (["en", "ar"] as const).map((lang) => {
    const tpl = templates.find((x) => x.language === lang);
    return { id: lang, label: t(lang === "en" ? "remLang.english" : "remLang.arabic"), dot: tpl ? tpl.meta_status === "draft" || tpl.meta_status === "rejected" : false };
  });
  return (
    <div className="space-y-3">
      <Tabs label={t("common.language")} variant="pill" value={language} onChange={setLanguage} items={items} />
      {current ? (
        <OneTemplate key={String(current.id)} template={current} canEdit={canEdit} connected={connected} onTemplate={onTemplate} onTemplates={onTemplates} />
      ) : (
        <p className="text-sm text-ink-500">{t("remTpl.noWording")}</p>
      )}
    </div>
  );
}

function OneTemplate({
  template,
  canEdit,
  connected,
  onTemplate,
  onTemplates,
}: {
  template: WhatsAppTemplate;
  canEdit: boolean;
  connected: boolean;
  onTemplate: (t: WhatsAppTemplate) => void;
  onTemplates: (t: WhatsAppTemplate[]) => void;
}) {
  const clinic = useClinicIdentity();
  const { t } = useTranslation();
  const [body, setBody] = useState(template.body);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const dirty = body.trim() !== template.body.trim();
  const check = useMemo(() => validateBody(body, template.params, t), [body, template.params, t]);
  const isAr = template.language === "ar";

  const insert = (n: number) => {
    const el = area.current;
    const token = `{{${n}}}`;
    if (!el) return setBody((b) => b + token);
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const next = body.slice(0, start) + token + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const save = async () => {
    if (check.error) return toast.error(check.error);
    setSaving(true);
    try {
      const saved = await saveTemplate(template.id, body.trim());
      onTemplate({ ...template, ...saved });
      toast.success(template.meta_status === "approved" ? t("remTpl.savedDraft") : t("remTpl.saved"));
    } catch (err) {
      toast.error(errorText(err, t("remTpl.saveFailed")));
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      if (dirty) {
        if (check.error) return toast.error(check.error);
        const saved = await saveTemplate(template.id, body.trim());
        onTemplate({ ...template, ...saved });
      }
      const r = await submitTemplates([template.id]);
      onTemplates(r.templates);
      const mine = r.results.find((x) => String(x.id) === String(template.id));
      if (mine?.ok) toast.success(t("remTpl.sent"));
      else toast.error(mine?.message ?? t("remTpl.refused"));
    } catch (err) {
      toast.error(errorText(err, t("remTab.submitFailed")));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={META_STATUS_TONE[template.meta_status]}>{t(META_STATUS_LABEL[template.meta_status])}</Badge>
        <span className="text-xs text-ink-500">{t(META_STATUS_MEANING[template.meta_status])}</span>
      </div>
      {template.meta_status === "rejected" && (
        <div className="rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-xs text-brick-800">
          {template.meta_reason && (
            <p className="mb-1">
              {t("remTpl.said")} <strong>{template.meta_reason}</strong>
            </p>
          )}
          <p>{fill(t("remTpl.commonReasons"), { reasons: REJECTION_REASONS.map((key) => t(key)).join("; ") })}</p>
        </div>
      )}
      <FormField label={t("remTpl.message")} hint={`${body.length} / ${BODY_MAX}`}>
        <textarea
          ref={area}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          dir={isAr ? "rtl" : "ltr"}
          disabled={!canEdit}
          className={cn(inputClass, "min-h-32 h-auto py-2.5 leading-relaxed")}
        />
      </FormField>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="me-1 text-xs text-ink-500">{t("remTpl.insert")}</span>
        {template.params.map((p, i) => (
          <button key={p} type="button" onClick={() => insert(i + 1)} disabled={!canEdit} className="press rounded-md border border-ink-200 bg-card px-2 py-1 text-xs text-ink-700 hover:bg-ink-50 disabled:opacity-50">
            <span className="tabular-nums text-ink-500">{`{{${i + 1}}}`}</span> {PLACEHOLDER_LABEL[p] ? t(PLACEHOLDER_LABEL[p]) : p}
          </button>
        ))}
      </div>
      {check.error && <p className="text-xs text-brick-700">{check.error}</p>}
      {!check.error && check.warning && <p className="text-xs text-honey-800">{check.warning}</p>}

      <div>
        <div className="mb-1 text-xs font-medium text-ink-600">{t("remTpl.preview")}</div>
        {/* WhatsApp's own colours, light and dark, not the app's: the preview
            must read like the phone whatever the app's mode or accent. */}
        <div className="flex rounded-lg bg-[#efeae2] p-3 dark:bg-[#0b141a]">
          <div dir={isAr ? "rtl" : "ltr"} className="max-w-md rounded-lg rounded-ss-sm bg-[#d9fdd3] px-3.5 py-2 text-sm leading-relaxed text-[#111b21] dark:bg-[#005c4b] dark:text-[#e9edef]">
            {renderPreview(body, template.params, template.language, clinic?.name) || <span className="text-[#667781] dark:text-[#8696a0]">{t("remTpl.nothingYet")}</span>}
            <span className="ms-2 inline-block align-bottom text-[10px] text-[#667781] dark:text-[#8696a0]">
              10:31 <span className="text-[#53bdeb]">✓✓</span>
            </span>
          </div>
        </div>
      </div>

      {canEdit && (
        <div className="flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">
          <Button size="sm" variant="outline" onClick={() => void save()} disabled={!dirty || saving || !!check.error}>
            {saving ? t("common.saving") : t("remTpl.save")}
          </Button>
          {body !== template.default_body && (
            <Button size="sm" variant="ghost" onClick={() => setBody(template.default_body)}>
              {t("remTpl.useSuggested")}
            </Button>
          )}
          <Button size="sm" onClick={() => void submit()} disabled={submitting || !connected || !!check.error || (template.meta_status === "pending" && !dirty) || (template.meta_status === "approved" && !dirty)} title={connected ? undefined : t("remTab.connectFirst")}>
            {submitting ? t("remTab.submitting") : t("remTpl.submit")}
          </Button>
        </div>
      )}
      {template.meta_status === "approved" && canEdit && (
        <p className="text-xs text-ink-500">{t("remTpl.approvedNote")}</p>
      )}
    </div>
  );
}
