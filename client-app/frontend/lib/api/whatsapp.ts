import { json, request } from "./request";

/*
 * WhatsApp reminders: the API contract of /api/whatsapp/*.
 *
 *   GET/PUT/DELETE connection       the clinic's number (secrets never returned)
 *   POST connection/test            check with Meta, send hello_world to a number
 *   GET templates, PUT templates/:id, POST templates/submit, POST templates/refresh-status
 *   GET rules, PUT rules/:kind
 *   GET messages                    the paged log (usePagedList reads it directly)
 *   POST run                        send what is due now
 *   POST messages/:id/retry
 */

export type ConnectionStatus = "not_connected" | "unverified" | "connected" | "error";

export interface WhatsAppConnection {
  configured: boolean;
  display_phone: string | null;
  phone_number_id: string | null;
  waba_id: string | null;
  has_access_token: boolean;
  has_app_secret: boolean;
  default_country_code: string;
  default_language: MessageLanguage;
  status: ConnectionStatus;
  last_test_at: string | null;
  last_test_ok: boolean | null;
  last_error: string | null;
  webhook_url: string | null;
  verify_token: string | null;
  dry_run: boolean;
}

export interface ConnectionInput {
  display_phone?: string;
  phone_number_id: string;
  waba_id: string;
  access_token?: string;
  app_secret?: string;
  default_country_code?: string;
  default_language?: MessageLanguage;
}

export interface TestResult {
  ok: boolean;
  display_phone: string | null;
  message: string;
  message_id?: string;
  code?: string;
  connection: WhatsAppConnection;
}

export type TemplateKind = "appointment_reminder" | "booking_confirmation" | "unpaid_bill" | "recall" | "staff_daily" | "custom";
export type MessageLanguage = "en" | "ar";
export type MetaStatus = "draft" | "pending" | "approved" | "rejected" | "paused";

export interface WhatsAppTemplate {
  id: number | string;
  kind: TemplateKind;
  language: MessageLanguage;
  meta_name: string;
  category: "UTILITY" | "MARKETING";
  body: string;
  meta_status: MetaStatus;
  meta_reason: string | null;
  submitted_at: string | null;
  status_checked_at: string | null;
  /** What each {{n}} stands for, in order. */
  params: string[];
  default_body: string;
  /** The clinic's own reminder this wording belongs to; null for a built-in kind. */
  custom_reminder_id: number | string | null;
}

/** The parts a reminder of the clinic's own is built from (mirrors custom-rules.ts on the API). */
export type TriggerType = "procedure" | "appointment" | "since_last_visit" | "date_on_file" | "unpaid_bill" | "yearly" | "monthly" | "weekly" | "once" | "query";
export type DateField = "birthday" | "first_visit" | "registration";
export type RuleTrigger =
  | { type: "procedure"; procedure: string | null; days_after: number }
  | { type: "appointment"; when: "before" | "after"; days: number }
  | { type: "since_last_visit"; days: number; repeat_every_days: number | null }
  | { type: "date_on_file"; field: DateField; days_offset: number }
  | { type: "unpaid_bill"; days_overdue: number; repeat_every_days: number | null }
  | { type: "yearly"; month: number; day: number }
  | { type: "monthly"; day: number }
  | { type: "weekly"; weekday: number }
  | { type: "once"; date: string }
  /** The audience query says when: each row is a patient with the day it is due, what it is about and a detail for the wording. */
  | { type: "query"; repeat_every_days: number | null };

/**
 * A condition: one fact about the patient, compared one way (mirrors FIELDS / OPS
 * in custom-rules.ts on the API). The kind of the field decides the operators
 * and the shape of `value`:
 *   number   eq ne gt gte lt lte between          value: number, or [low, high]
 *   past     within not_within before after never ever   value: days, or "YYYY-MM-DD"
 *   future   within not_within none any           value: days ahead
 *   choice   in not_in                            value: string[]
 *   text     is is_not contains not_contains set not_set   value: string
 *   history  had never_had (+ within_days)        value: string[] (procedures, doctor ids)
 */
export type FieldKind = "number" | "past" | "future" | "choice" | "text" | "history";
export type FieldKey =
  | "age" | "visits" | "no_shows" | "cancellations" | "owed" | "unpaid_bills" | "overdue_days" | "paid_total" | "planned_work"
  | "last_visit" | "first_visit" | "registered" | "last_missed" | "last_message" | "last_payment"
  | "next_booking" | "birthday"
  | "gender" | "language" | "birth_month" | "marital_status" | "planned_procedure"
  | "nationality" | "city" | "governate" | "occupation" | "insurance"
  | "procedure" | "doctor";
export type ConditionValue = number | string | string[] | [number, number];
export interface Condition {
  field: FieldKey;
  op: string;
  value: ConditionValue | null;
  within_days: number | null;
}
/** A group inside the list: any one of these holds, or all of them do. */
export type ConditionGroup = { any: Condition[] } | { all: Condition[] };
export type ConditionItem = Condition | ConditionGroup;
export const isGroup = (c: ConditionItem): c is ConditionGroup => "any" in c || "all" in c;
export const groupItems = (g: ConditionGroup): Condition[] => ("any" in g ? g.any : g.all);
export const groupMatch = (g: ConditionGroup): Match => ("any" in g ? "any" : "all");
/** How the top-level conditions combine. */
export type Match = "all" | "any";

/**
 * The audience as a query the assistant wrote, explained for the clinic. The
 * page never sees the SQL: `ref` is the query sealed by the API, handed back
 * as it is to preview or save the rule.
 */
export interface AudienceQuery {
  ref: string;
  summary: string;
  steps: string[];
}
/** Who an audience query reaches today. */
export interface AudiencePreview {
  count: number;
  sample: string[];
}

/** The clinic's own lists a condition can pick from. */
export interface RuleVocabulary {
  procedures: string[];
  doctors: { id: string; name: string }[];
}

/** When the rule may fire at all, and how many it may reach at once. */
export interface RuleLimits {
  send_weekdays: number[];
  active_from: string | null;
  active_until: string | null;
  max_per_run: number | null;
}

export interface RuleDefinition {
  trigger: RuleTrigger;
  audience: "patients" | "staff";
  /** With match "all" every item holds (a group inside when any of its conditions does); with "any" one is enough (a group inside when all of its hold). */
  conditions: ConditionItem[];
  match: Match;
  /** Set when the assistant wrote the audience as a query; the conditions still apply on top. */
  audience_query: AudienceQuery | null;
  limits: RuleLimits;
}

/** A reminder the clinic defines, built from parts. */
export interface CustomReminder {
  id: number | string;
  name: string;
  definition: RuleDefinition;
  at_time: string | null;
  enabled: boolean;
  channels: Channels;
  /** What {{1}}.. stand for in its wording, from the trigger. */
  params: string[];
  /** The rule in one line, as the engine reads it. */
  summary: string;
  /** On an update: the new parts fill different placeholders, so the wording started again. */
  wording_reset?: boolean;
}

export interface CustomReminderInput {
  name: string;
  definition: RuleDefinition;
  at_time?: string;
  enabled?: boolean;
  channels?: Channels;
  /** The wording to start with (on create); the suggested one when omitted. */
  body_en?: string;
  body_ar?: string;
}

/** What the AI made of a sentence: the parts of the form plus a wording, nothing saved. */
export interface ReminderDraft {
  name: string;
  definition: RuleDefinition;
  at_time: string;
  body_en: string;
  body_ar: string;
  summary: string;
  /** Set when the wish needs something the parts cannot express; the closest rule is filled in. */
  unsupported?: string;
}

export type RuleKind =
  | "appointment_day_before"
  | "appointment_morning_of"
  | "booking_confirmation"
  | "unpaid_bill"
  | "recall"
  | "staff_daily";

/** How a reminder goes out. */
export type Channels = "whatsapp" | "email" | "both";

export interface WhatsAppRule {
  id: number | string;
  kind: RuleKind;
  enabled: boolean;
  channels: Channels;
  at_time: string | null;
  days_after_due: number | null;
  repeat_every_days: number | null;
  months_since_visit: number | null;
  max_per_run: number | null;
  /** The settings this kind uses. */
  fields: string[];
}

export interface RuleInput {
  enabled?: boolean;
  channels?: Channels;
  at_time?: string;
  days_after_due?: number;
  repeat_every_days?: number;
  months_since_visit?: number;
  max_per_run?: number;
}

export type MessageKind = RuleKind | "custom";

export type MessageStatus = "queued" | "sent" | "delivered" | "read" | "failed" | "skipped";

export interface WhatsAppMessage {
  id: number | string;
  kind: MessageKind;
  recipient_kind: "patient" | "staff";
  to_name: string | null;
  to_phone: string | null;
  /** whatsapp | email: the channel this row went by. */
  channel: "whatsapp" | "email";
  to_email: string | null;
  patient_id: number | string | null;
  user_id: number | string | null;
  appointment_id: number | string | null;
  appointment_date: string | null;
  invoice_id: number | string | null;
  invoice_number: string | null;
  custom_reminder_id: number | string | null;
  custom_reminder_name: string | null;
  language: MessageLanguage | null;
  template_name: string | null;
  params: string[];
  status: MessageStatus;
  skip_reason: string | null;
  error_code: string | null;
  error: string | null;
  attempts: number;
  trigger: "cron" | "run" | "event" | "retry";
  scheduled_for: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
  failed_at: string | null;
  created_at: string;
}

export interface RunResult {
  queued: number;
  sent: number;
  failed: number;
  skipped: number;
  duplicates: number;
  reason?: "not_connected";
}

export const fetchConnection = () => request<WhatsAppConnection>("/api/whatsapp/connection");

/** The clinic's email sender (never its mail password). */
export interface EmailSettings {
  configured: boolean;
  enabled: boolean;
  from_name: string | null;
  reply_to: string | null;
  from_email: string | null;
  smtp_host: string | null;
  smtp_port: number | null;
  smtp_secure: boolean;
  smtp_user: string | null;
  has_smtp_password: boolean;
  /** No own server: the platform's mail server sends with the clinic's name. */
  uses_platform_mail: boolean;
  last_test_at: string | null;
  last_test_ok: boolean | null;
  last_error: string | null;
  dry_run: boolean;
}
export interface EmailSettingsInput {
  from_name: string;
  reply_to?: string;
  from_email?: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_secure?: boolean;
  smtp_user?: string;
  smtp_password?: string;
  enabled?: boolean;
}
export const fetchEmailSettings = () => request<EmailSettings>("/api/whatsapp/email");
export const saveEmailSettings = (input: EmailSettingsInput) => request<EmailSettings>("/api/whatsapp/email", json("PUT", input));
export const deleteEmailSettings = () => request<EmailSettings>("/api/whatsapp/email", json("DELETE"));
export const testEmail = (to?: string) =>
  request<{ ok: boolean; message: string; code?: string; email: EmailSettings }>("/api/whatsapp/email/test", json("POST", to ? { to } : {}));
export const saveConnection = (input: ConnectionInput) =>
  request<WhatsAppConnection>("/api/whatsapp/connection", json("PUT", input));
export const disconnectWhatsApp = () =>
  request<WhatsAppConnection>("/api/whatsapp/connection", json("DELETE"));
export const testConnection = (to?: string) =>
  request<TestResult>("/api/whatsapp/connection/test", json("POST", to ? { to } : {}));

export const fetchTemplates = () => request<WhatsAppTemplate[]>("/api/whatsapp/templates");
export const saveTemplate = (id: number | string, body: string) =>
  request<WhatsAppTemplate>(`/api/whatsapp/templates/${id}`, json("PUT", { body }));
export const submitTemplates = (ids?: (number | string)[]) =>
  request<{
    results: { id: number | string; kind: TemplateKind; language: MessageLanguage; ok: boolean; message?: string }[];
    templates: WhatsAppTemplate[];
  }>("/api/whatsapp/templates/submit", json("POST", ids ? { ids: ids.map(Number) } : {}));
export const refreshTemplates = () =>
  request<WhatsAppTemplate[]>("/api/whatsapp/templates/refresh-status", json("POST", {}));

export const fetchRules = () => request<WhatsAppRule[]>("/api/whatsapp/rules");
export const saveRule = (kind: RuleKind, input: RuleInput) =>
  request<WhatsAppRule>(`/api/whatsapp/rules/${kind}`, json("PUT", input));

export const fetchCustomReminders = () => request<CustomReminder[]>("/api/whatsapp/custom-reminders");
export const createCustomReminder = (input: CustomReminderInput) =>
  request<CustomReminder>("/api/whatsapp/custom-reminders", json("POST", input));
export const updateCustomReminder = (id: number | string, input: Partial<CustomReminderInput>) =>
  request<CustomReminder>(`/api/whatsapp/custom-reminders/${id}`, json("PUT", input));
export const deleteCustomReminder = (id: number | string) =>
  request<{ deleted: true }>(`/api/whatsapp/custom-reminders/${id}`, json("DELETE"));
export const draftCustomReminder = (text: string) =>
  request<ReminderDraft>("/api/whatsapp/custom-reminders/draft", json("POST", { text }));
export const fetchRuleVocabulary = () => request<RuleVocabulary>("/api/whatsapp/custom-reminders/vocabulary");

/** One turn of the conversation that builds a reminder; the client keeps the transcript. */
export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}
export type ChatProposal = ReminderDraft & {
  audience: (AudienceQuery & AudiencePreview) | null;
  /** The other reminders of the same wish, when it needs several (day 1, day 7, day 30...). */
  extra: ChatProposal[];
};
export interface ChatReply {
  kind: "question" | "proposal";
  text: string;
  draft?: ChatProposal;
}
export const chatCustomReminder = (messages: ChatTurn[]) =>
  request<ChatReply>("/api/whatsapp/custom-reminders/chat", json("POST", { messages }));
export const previewAudience = (ref: string) =>
  request<AudiencePreview>("/api/whatsapp/custom-reminders/audience-preview", json("POST", { ref }));

export const runNow = () => request<RunResult>("/api/whatsapp/run", json("POST", {}));
export const retryMessage = (id: number | string) =>
  request<WhatsAppMessage>(`/api/whatsapp/messages/${id}/retry`, json("POST", {}));
