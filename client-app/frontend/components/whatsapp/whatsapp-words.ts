import type { BadgeTone } from "@/components/ui/Badge";
import type {
  MessageLanguage,
  MessageKind,
  MessageStatus,
  MetaStatus,
  RuleKind,
  TemplateKind,
  WhatsAppMessage,
  DateField,
  FieldKey,
  FieldKind,
  RuleDefinition,
  RuleLimits,
  TriggerType,
} from "@/lib/api/whatsapp";

/*
 * The words of the WhatsApp page, in one place, like money-words.ts: what
 * each reminder is, what each placeholder stands for, what each status
 * means to a secretary, and the help a non-technical owner needs to connect
 * a number. The values are i18n keys (the "rem…" groups of
 * lib/i18n/translations), read by the screens with t(); a sentence built
 * from parts takes t.
 */

/** The page's t() from useTranslation(). */
export type Translate = (key: string) => string;

/** A word with its {holes} filled in one pass, so a value is inserted as it is and never read again. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in values ? String(values[name]) : hole));
}

/** The five built-in cards of the Reminders tab, in the order they are shown. */
export const CARD_KINDS: Exclude<TemplateKind, "custom">[] = [
  "appointment_reminder",
  "booking_confirmation",
  "unpaid_bill",
  "recall",
  "staff_daily",
];

/** The rules each card controls. */
export const RULES_OF_CARD: Record<Exclude<TemplateKind, "custom">, RuleKind[]> = {
  appointment_reminder: ["appointment_day_before", "appointment_morning_of"],
  booking_confirmation: ["booking_confirmation"],
  unpaid_bill: ["unpaid_bill"],
  recall: ["recall"],
  staff_daily: ["staff_daily"],
};

export const KIND_TITLE: Record<TemplateKind, string> = {
  appointment_reminder: "remKind.title.appointment_reminder",
  booking_confirmation: "remKind.title.booking_confirmation",
  unpaid_bill: "remKind.title.unpaid_bill",
  recall: "remKind.title.recall",
  staff_daily: "remKind.title.staff_daily",
  custom: "remKind.title.custom",
};

export const KIND_DESCRIPTION: Record<TemplateKind, string> = {
  appointment_reminder: "remKind.description.appointment_reminder",
  booking_confirmation: "remKind.description.booking_confirmation",
  unpaid_bill: "remKind.description.unpaid_bill",
  recall: "remKind.description.recall",
  staff_daily: "remKind.description.staff_daily",
  custom: "remKind.description.custom",
};

export const RULE_TITLE: Record<RuleKind, string> = {
  appointment_day_before: "remRule.day_before",
  appointment_morning_of: "remRule.morning_of",
  booking_confirmation: "remRule.booked",
  unpaid_bill: "remRule.unpaid_bill",
  recall: "remKind.title.recall",
  staff_daily: "remRule.staff_daily",
};

/** Who gets it, in one line. */
export const KIND_RECIPIENTS: Record<TemplateKind, string> = {
  appointment_reminder: "remKind.recipients.patient",
  booking_confirmation: "remKind.recipients.patient",
  unpaid_bill: "remKind.recipients.unpaid_bill",
  recall: "remKind.recipients.recall",
  staff_daily: "remKind.recipients.staff_daily",
  custom: "remKind.recipients.custom",
};

/** The triggers a reminder of the clinic's own can be built on. */
export const TRIGGER_TITLE: Record<TriggerType, string> = {
  procedure: "remTrigger.title.procedure",
  appointment: "remTrigger.title.appointment",
  since_last_visit: "remTrigger.title.since_last_visit",
  date_on_file: "remTrigger.title.date_on_file",
  unpaid_bill: "remTrigger.title.unpaid_bill",
  yearly: "remTrigger.title.yearly",
  monthly: "remTrigger.title.monthly",
  weekly: "remTrigger.title.weekly",
  once: "remTrigger.title.once",
  query: "remTrigger.title.query",
};
export const TRIGGER_HINT: Record<TriggerType, string> = {
  procedure: "remTrigger.hint.procedure",
  appointment: "remTrigger.hint.appointment",
  since_last_visit: "remTrigger.hint.since_last_visit",
  date_on_file: "remTrigger.hint.date_on_file",
  unpaid_bill: "remTrigger.hint.unpaid_bill",
  yearly: "remTrigger.hint.yearly",
  monthly: "remTrigger.hint.monthly",
  weekly: "remTrigger.hint.weekly",
  once: "remTrigger.hint.once",
  query: "remTrigger.hint.query",
};
export const DATE_FIELD_TITLE: Record<DateField, string> = {
  birthday: "remTrigger.dateField.birthday",
  first_visit: "remTrigger.dateField.first_visit",
  registration: "remTrigger.dateField.registration",
};

/** The page languages' calendars, as the dashboards use them (Lebanese Arabic month names). */
const LOCALE: Record<string, string> = { en: "en-US", fr: "fr-FR", ar: "ar-LB" };

/** The weekday names, Sunday first, in the page's language. */
export function weekdayNames(language: string, width: "long" | "short" = "long"): string[] {
  const format = new Intl.DateTimeFormat(LOCALE[language] ?? language, { weekday: width, timeZone: "UTC" });
  // 4 January 2026 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => format.format(new Date(Date.UTC(2026, 0, 4 + i))));
}

/** The month names, January first, in the page's language. */
export function monthNames(language: string): string[] {
  const format = new Intl.DateTimeFormat(LOCALE[language] ?? language, { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, i) => format.format(new Date(Date.UTC(2026, i, 1))));
}

/** The headings of the condition menu, in the order it shows them. */
export type FieldGroup = "visits" | "money" | "treatment" | "about" | "messages";
export const FIELD_GROUPS: FieldGroup[] = ["visits", "money", "treatment", "about", "messages"];
export const FIELD_GROUP_LABEL: Record<FieldGroup, string> = {
  visits: "remField.group.visits",
  money: "nav.money",
  treatment: "remField.group.treatment",
  about: "remField.group.about",
  messages: "whatsapp.tabMessages",
};

/**
 * The facts a condition can be about, in the order the menu shows them
 * (mirrors FIELDS in custom-rules.ts on the API): the kind decides the
 * operators and the value control, the group is the menu heading.
 */
export interface FieldWords {
  kind: FieldKind;
  label: string;
  group: FieldGroup;
  /** number: what is counted; past/future: nothing (the control picks days / weeks / months). */
  unit?: string;
  /** choice: value → label; "procedures" and "doctors" come from the vocabulary, "months" from the calendar. */
  options?: [string, string][] | "procedures" | "doctors" | "months";
}
export const LANGUAGE_WORD: Record<string, string> = { en: "remLang.english", ar: "remLang.arabic", fr: "remLang.french" };
export const FIELD_WORDS: Record<FieldKey, FieldWords> = {
  last_visit: { kind: "past", label: "remField.label.last_visit", group: "visits" },
  first_visit: { kind: "past", label: "remField.label.first_visit", group: "visits" },
  registered: { kind: "past", label: "remField.label.registered", group: "visits" },
  visits: { kind: "number", label: "remField.label.visits", group: "visits", unit: "remField.unit.visits" },
  next_booking: { kind: "future", label: "remField.label.next_booking", group: "visits" },
  last_missed: { kind: "past", label: "remField.label.last_missed", group: "visits" },
  no_shows: { kind: "number", label: "remField.label.no_shows", group: "visits", unit: "remField.unit.missed" },
  cancellations: { kind: "number", label: "remField.label.cancellations", group: "visits", unit: "remField.unit.cancelled" },
  doctor: { kind: "history", label: "remField.label.doctor", group: "visits", options: "doctors" },
  owed: { kind: "number", label: "remField.label.owed", group: "money" },
  unpaid_bills: { kind: "number", label: "money.unpaidInvoices", group: "money", unit: "remField.unit.invoices" },
  overdue_days: { kind: "number", label: "remField.label.overdue_days", group: "money", unit: "remUnit.days" },
  paid_total: { kind: "number", label: "remField.label.paid_total", group: "money" },
  last_payment: { kind: "past", label: "remField.label.last_payment", group: "money" },
  procedure: { kind: "history", label: "remField.label.procedure", group: "treatment", options: "procedures" },
  planned_procedure: { kind: "choice", label: "remField.label.planned_procedure", group: "treatment", options: "procedures" },
  planned_work: { kind: "number", label: "remField.label.planned_work", group: "treatment", unit: "remField.unit.procedures" },
  age: { kind: "number", label: "remField.label.age", group: "about", unit: "remUnit.years" },
  gender: { kind: "choice", label: "patients.gender", group: "about", options: [["male", "patients.male"], ["female", "patients.female"]] },
  language: { kind: "choice", label: "common.language", group: "about", options: [["en", "remLang.english"], ["ar", "remLang.arabic"], ["fr", "remLang.french"]] },
  birthday: { kind: "future", label: "remField.label.birthday", group: "about" },
  birth_month: { kind: "choice", label: "remField.label.birth_month", group: "about", options: "months" },
  marital_status: {
    kind: "choice",
    label: "patients.file.maritalStatus",
    group: "about",
    options: [
      ["single", "remField.option.single"],
      ["married", "remField.option.married"],
      ["divorced", "remField.option.divorced"],
      ["widowed", "remField.option.widowed"],
      ["other", "patients.otherGender"],
    ],
  },
  nationality: { kind: "text", label: "patients.file.nationality", group: "about" },
  city: { kind: "text", label: "patients.file.city", group: "about" },
  governate: { kind: "text", label: "patients.file.governate", group: "about" },
  occupation: { kind: "text", label: "patients.file.occupation", group: "about" },
  insurance: { kind: "text", label: "remField.label.insurance", group: "about" },
  last_message: { kind: "past", label: "remField.label.last_message", group: "messages" },
};

/** The operators of each kind, in words, in the order the menu shows them. */
export const OP_WORDS: Record<FieldKind, [string, string][]> = {
  number: [
    ["gte", "remOp.number.gte"],
    ["lte", "remOp.number.lte"],
    ["gt", "remOp.number.gt"],
    ["lt", "remOp.number.lt"],
    ["eq", "remOp.number.eq"],
    ["ne", "remOp.number.ne"],
    ["between", "remOp.number.between"],
  ],
  past: [
    ["within", "remOp.past.within"],
    ["not_within", "remOp.past.not_within"],
    ["before", "remOp.past.before"],
    ["after", "remOp.past.after"],
    ["never", "remOp.past.never"],
    ["ever", "remOp.past.ever"],
  ],
  future: [
    ["within", "remOp.future.within"],
    ["not_within", "remOp.future.not_within"],
    ["none", "remOp.future.none"],
    ["any", "remOp.future.any"],
  ],
  choice: [
    ["in", "remOp.choice.in"],
    ["not_in", "remOp.choice.not_in"],
  ],
  text: [
    ["is", "remOp.text.is"],
    ["is_not", "remOp.text.is_not"],
    ["contains", "remOp.text.contains"],
    ["not_contains", "remOp.text.not_contains"],
    ["set", "remOp.text.set"],
    ["not_set", "remOp.text.not_set"],
  ],
  history: [
    ["had", "remOp.history.had"],
    ["never_had", "remOp.history.never_had"],
  ],
};
/** Operators that take no value. */
export const BARE_OPS = ["never", "ever", "none", "any", "set", "not_set"];
export const EMPTY_LIMITS: RuleLimits = { send_weekdays: [], active_from: null, active_until: null, max_per_run: null };

/** What {{1}}.. stand for in a rule's wording (mirrors paramsOfRule on the API). */
export function paramsOfRule(def: RuleDefinition): string[] {
  switch (def.trigger.type) {
    case "procedure":
      return ["patient_name", "procedure", "date", "clinic"];
    case "appointment":
      return ["patient_name", "date", "time", "doctor", "clinic"];
    case "since_last_visit":
      return ["patient_name", "date", "clinic"];
    case "date_on_file":
      return ["patient_name", "clinic"];
    case "unpaid_bill":
      return ["patient_name", "amount", "bill_number", "clinic"];
    case "query":
      return ["patient_name", "date", "detail", "clinic"];
    default:
      return def.audience === "staff" ? ["doctor_name", "date", "clinic"] : ["patient_name", "date", "clinic"];
  }
}

/** Who a rule reaches, in one line (an i18n key). */
export function recipientsOfRule(def: RuleDefinition): string {
  return def.audience === "staff" ? "remKind.recipients.staff_daily" : "remKind.recipients.rulePatients";
}

/** What each {{n}} stands for, in words, per kind. */
export const PLACEHOLDER_LABEL: Record<string, string> = {
  patient_name: "remPlaceholder.patient_name",
  date: "common.date",
  time: "common.time",
  doctor: "appointments.doctor",
  clinic: "settings.clinicName",
  amount: "expenses.amount",
  bill_number: "remPlaceholder.bill_number",
  months: "remPlaceholder.months",
  doctor_name: "remPlaceholder.doctor_name",
  count: "remPlaceholder.count",
  list: "remPlaceholder.list",
  procedure: "billing.procedureCol",
  detail: "remPlaceholder.detail",
};

/** Sample values for the preview, in the wording's own language (not the page's). */
export const SAMPLE: Record<string, Record<MessageLanguage, string>> = {
  patient_name: { en: "Maya Haddad", ar: "مايا حداد" },
  date: { en: "Tuesday, 12 November 2026", ar: "الثلاثاء، 12 تشرين الثاني 2026" },
  time: { en: "10:30", ar: "10:30" },
  doctor: { en: "Dr. Karim Nasser", ar: "د. كريم نصر" },
  clinic: { en: "Basmaflow", ar: "Basmaflow" },
  amount: { en: "$120.00", ar: "US$ 120.00" },
  bill_number: { en: "IV26-00017", ar: "IV26-00017" },
  months: { en: "6", ar: "6" },
  doctor_name: { en: "Dr. Karim Nasser", ar: "د. كريم نصر" },
  count: { en: "4", ar: "4" },
  list: { en: "09:00 Maya Haddad (check-up) · 10:30 Ali Nasser (filling)", ar: "09:00 مايا حداد · 10:30 علي نصر" },
  procedure: { en: "Root Canal", ar: "علاج العصب" },
};

/** The wording with its placeholders filled with sample values. */
export function renderPreview(body: string, params: string[], language: MessageLanguage, clinicName?: string): string {
  return body.replace(/\{\{\s*(\d+)\s*\}\}/g, (_, n) => {
    const key = params[Number(n) - 1];
    if (!key) return `{{${n}}}`;
    if (key === "clinic" && clinicName) return clinicName;
    return SAMPLE[key]?.[language] ?? `{{${n}}}`;
  });
}

export const BODY_MAX = 1024;

/** Why a wording cannot be submitted (brick) or is risky (honey), or nothing. */
export function validateBody(body: string, params: string[], t: Translate): { error?: string; warning?: string } {
  const text = body.trim();
  if (!text) return { error: t("remCheck.empty") };
  if (text.length > BODY_MAX) return { error: fill(t("remCheck.tooLong"), { max: BODY_MAX }) };
  const range = { first: "{{1}}", last: `{{${params.length}}}` };
  const seen = new Set<number>();
  for (const m of text.matchAll(/\{\{\s*([^}]*)\s*\}\}/g)) {
    const n = Number(m[1]);
    if (!Number.isInteger(n) || n < 1) return { error: fill(t("remCheck.notPlaceholder"), { ...range, token: `{{${m[1]}}}` }) };
    if (n > params.length) return { error: fill(t("remCheck.outOfRange"), range) };
    seen.add(n);
  }
  for (let i = 1; i <= seen.size; i += 1) {
    if (!seen.has(i)) return { error: fill(t("remCheck.missing"), { token: `{{${i}}}`, first: "{{1}}", second: "{{2}}" }) };
  }
  if (/^\s*\{\{\d+\}\}/.test(text) || /\{\{\d+\}\}\s*[.!]?\s*$/.test(text)) {
    return { warning: t("remCheck.edges") };
  }
  return {};
}

/** Pasted credentials, cleaned: no spaces or line breaks, no leading "Bearer ". */
export const cleanPasted = (value: string) => value.replace(/^\s*Bearer\s+/i, "").replace(/\s+/g, "");

export const META_STATUS_LABEL: Record<MetaStatus, string> = {
  draft: "remMeta.label.draft",
  pending: "remMeta.label.pending",
  approved: "remMeta.label.approved",
  rejected: "remMeta.label.rejected",
  paused: "remMeta.label.paused",
};
export const META_STATUS_TONE: Record<MetaStatus, BadgeTone> = {
  draft: "neutral",
  pending: "honey",
  approved: "leaf",
  rejected: "brick",
  paused: "brick",
};
export const META_STATUS_MEANING: Record<MetaStatus, string> = {
  draft: "remMeta.meaning.draft",
  pending: "remMeta.meaning.pending",
  approved: "remMeta.meaning.approved",
  rejected: "remMeta.meaning.rejected",
  paused: "remMeta.meaning.paused",
};
export const REJECTION_REASONS = ["remMeta.reason.edge", "remMeta.reason.adjacent", "remMeta.reason.advert", "remMeta.reason.bare"];

export const MESSAGE_STATUS_LABEL: Record<MessageStatus, string> = {
  queued: "remMsgStatus.label.queued",
  sent: "remMsgStatus.label.sent",
  delivered: "remMsgStatus.label.delivered",
  read: "remMsgStatus.label.read",
  failed: "remMsgStatus.label.failed",
  skipped: "remMsgStatus.label.skipped",
};
export const MESSAGE_STATUS_TONE: Record<MessageStatus, BadgeTone> = {
  queued: "neutral",
  sent: "brand",
  delivered: "leaf",
  read: "leaf",
  failed: "brick",
  skipped: "honey",
};
export const MESSAGE_STATUS_MEANING: Record<MessageStatus, string> = {
  queued: "remMsgStatus.meaning.queued",
  sent: "remMsgStatus.meaning.sent",
  delivered: "remMsgStatus.meaning.delivered",
  read: "remMsgStatus.meaning.read",
  failed: "remMsgStatus.meaning.failed",
  skipped: "remMsgStatus.meaning.skipped",
};

export const SKIP_REASON_TEXT: Record<string, string> = {
  email_opt_out: "remSkip.email_opt_out",
  no_email: "remSkip.no_email",
  email_not_configured: "remSkip.email_not_configured",
  opted_out: "remSkip.opted_out",
  bad_phone: "remSkip.bad_phone",
  no_template: "remSkip.no_template",
  template_not_approved: "remSkip.template_not_approved",
  too_late: "remSkip.too_late",
  not_connected: "remSkip.not_connected",
  no_appointments: "remSkip.no_appointments",
};

export const ERROR_CODE_TEXT: Record<string, string> = {
  invalid_token: "remError.invalid_token",
  not_on_whatsapp: "remError.not_on_whatsapp",
  re_engagement: "remError.re_engagement",
  recipient_not_allowed: "remError.recipient_not_allowed",
  template_missing: "remError.template_missing",
  template_paused: "remError.template_paused",
  param_mismatch: "remError.param_mismatch",
  rate_limited: "remError.rate_limited",
  unreachable: "remError.unreachable",
  interrupted: "remError.interrupted",
  number_not_registered: "remError.number_not_registered",
  delivery_failed: "remError.delivery_failed",
};

/** The reason a row did not reach the patient, in words; a code we have no words for is shown as the API gave it. */
export function messageReason(m: WhatsAppMessage, t: Translate): string | null {
  if (m.status === "skipped") {
    const key = SKIP_REASON_TEXT[m.skip_reason ?? ""];
    return key ? t(key) : m.skip_reason;
  }
  if (m.status === "failed") {
    const key = ERROR_CODE_TEXT[m.error_code ?? ""];
    return key ? t(key) : m.error ?? t("remError.fallback");
  }
  return null;
}

export const KIND_OF_RULE: Record<MessageKind, TemplateKind> = {
  custom: "custom",
  appointment_day_before: "appointment_reminder",
  appointment_morning_of: "appointment_reminder",
  booking_confirmation: "booking_confirmation",
  unpaid_bill: "unpaid_bill",
  recall: "recall",
  staff_daily: "staff_daily",
};

export const KIND_SHORT: Record<MessageKind, string> = {
  custom: "remKind.short.custom",
  appointment_day_before: "remKind.title.appointment_reminder",
  appointment_morning_of: "remKind.title.appointment_reminder",
  booking_confirmation: "remKind.title.booking_confirmation",
  unpaid_bill: "remKind.short.unpaid_bill",
  recall: "remKind.title.recall",
  staff_daily: "remKind.short.staff_daily",
};
