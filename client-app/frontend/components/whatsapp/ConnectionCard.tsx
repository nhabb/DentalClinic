"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { FormField, inputClass } from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ApiError, errorText } from "@/lib/api/request";
import { useTranslation } from "@/lib/i18n";
import {
  disconnectWhatsApp,
  saveConnection,
  testConnection,
  type MessageLanguage,
  type WhatsAppConnection,
} from "@/lib/api/whatsapp";
import { cleanPasted } from "./whatsapp-words";
import { DeliveryReceipts, GoodToKnow, NumberInApp, WhereToFind } from "./MetaHelp";
import { getCountryCallingCode } from "libphonenumber-js";
import { CountryPicker } from "@/components/ui/CountryPicker";
import { countryOfDial, PhoneField } from "@/components/ui/PhoneField";

/*
 * The clinic's number. Not connected: a guided form with the values Meta
 * gives and the help to find them. Connected: the number, its state, a test
 * box, and the ways back (edit the ids, replace the token, disconnect).
 */

interface Props {
  connection: WhatsAppConnection;
  onChange: (c: WhatsAppConnection) => void;
  canEdit: boolean;
  canSend: boolean;
}

type Translate = (key: string) => string;

/** The refusals the API names by code, each with its words under waConnection.errors. */
const CONNECTION_ERROR_KEY: Record<string, string> = {
  invalid_token: "waConnection.errors.invalid_token",
  phone_not_found: "waConnection.errors.phone_not_found",
  unreachable: "waConnection.errors.unreachable",
  bad_phone: "waConnection.errors.bad_phone",
  template_missing: "waConnection.errors.template_missing",
  number_not_registered: "waConnection.errors.number_not_registered",
  whatsapp_not_enabled: "waConnection.errors.whatsapp_not_enabled",
};

const connectionErrorText = (code: string | null | undefined, t: Translate) =>
  code && CONNECTION_ERROR_KEY[code] ? t(CONNECTION_ERROR_KEY[code]) : undefined;

const plainError = (err: unknown, fallback: string, t: Translate) =>
  connectionErrorText(err instanceof ApiError ? err.code : undefined, t) || errorText(err, fallback);

/** When the last test ran, in the page's language (Beirut time). */
const testDay = (at: string, language: string) =>
  new Date(at).toLocaleDateString(language, { timeZone: "Asia/Beirut", year: "numeric", month: "short", day: "numeric" });

export function ConnectionCard({ connection, onChange, canEdit, canSend }: Props) {
  const [editing, setEditing] = useState(!connection.configured);
  useEffect(() => {
    if (!connection.configured) setEditing(true);
  }, [connection.configured]);

  if (editing || !connection.configured) {
    return (
      <ConnectForm
        connection={connection}
        canEdit={canEdit}
        onSaved={(c) => {
          onChange(c);
          setEditing(false);
        }}
        onCancel={connection.configured ? () => setEditing(false) : undefined}
      />
    );
  }
  return <ConnectedPanel connection={connection} onChange={onChange} canEdit={canEdit} canSend={canSend} onEdit={() => setEditing(true)} />;
}

// ── Not connected: the guided form ────────────────────────────────────────

function ConnectForm({
  connection,
  canEdit,
  onSaved,
  onCancel,
}: {
  connection: WhatsAppConnection;
  canEdit: boolean;
  onSaved: (c: WhatsAppConnection) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const [phoneNumberId, setPhoneNumberId] = useState(connection.phone_number_id ?? "");
  const [wabaId, setWabaId] = useState(connection.waba_id ?? "");
  const [token, setToken] = useState("");
  const [secret, setSecret] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [countryCode, setCountryCode] = useState(connection.default_country_code || "961");
  const [language, setLanguage] = useState<MessageLanguage>(connection.default_language || "en");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const idLooksLikePhone = (v: string) => /^\+|^0|\s/.test(v) || (v.length > 0 && v.length < 10);
  const tokenLooksShort = token.length > 0 && token.length < 50;

  const save = async () => {
    setError("");
    const pn = cleanPasted(phoneNumberId);
    const wa = cleanPasted(wabaId);
    const tk = cleanPasted(token);
    const sc = cleanPasted(secret);
    if (!/^\d{5,30}$/.test(pn)) return setError(t("waConnection.phoneIdFormat"));
    if (!/^\d{5,30}$/.test(wa)) return setError(t("waConnection.wabaIdFormat"));
    if (!connection.has_access_token && tk.length < 20) return setError(t("waConnection.tokenMissing"));
    setSaving(true);
    try {
      const saved = await saveConnection({
        phone_number_id: pn,
        waba_id: wa,
        ...(tk ? { access_token: tk } : {}),
        ...(sc ? { app_secret: sc } : {}),
        default_country_code: countryCode,
        default_language: language,
      });
      toast.success(t("waConnection.saved"));
      onSaved(saved);
    } catch (err) {
      setError(plainError(err, t("waConnection.saveFailed"), t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!canEdit && <p className="rounded-lg bg-ink-50 px-3.5 py-2.5 text-xs text-ink-600">{t("waConnection.viewOnly")}</p>}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ink-900">{connection.configured ? t("waConnection.editTitle") : t("waConnection.connectTitle")}</h3>
        <p className="text-sm text-ink-600">{t("waConnection.intro")}</p>
        <ol className="list-decimal space-y-1 ps-5 text-sm text-ink-700 marker:text-ink-400">
          <li>{t("waConnection.step1")}</li>
          <li>{t("waConnection.step2")}</li>
          <li>{t("waConnection.step3")}</li>
        </ol>
      </div>

      <fieldset disabled={!canEdit || saving} className="grid gap-4 sm:grid-cols-2">
          <FormField label={t("waConnection.phoneId")} required hint={t("waConnection.longNumberHint")}>
            <input
              inputMode="numeric"
              dir="ltr"
              value={phoneNumberId}
              onChange={(e) => setPhoneNumberId(cleanPasted(e.target.value))}
              className={inputClass}
              placeholder="123456789012345"
            />
            {idLooksLikePhone(phoneNumberId) && <p className="mt-1 text-xs text-honey-800">{t("waConnection.looksLikePhone")}</p>}
          </FormField>
          <FormField label={t("waConnection.wabaId")} required hint={t("waConnection.wabaHint")}>
            <input inputMode="numeric" dir="ltr" value={wabaId} onChange={(e) => setWabaId(cleanPasted(e.target.value))} className={inputClass} placeholder="987654321098765" />
          </FormField>
          <FormField
            label={connection.has_access_token ? t("waConnection.tokenReplace") : t("waConnection.token")}
            required={!connection.has_access_token}
            hint={connection.has_access_token ? t("waConnection.tokenKeepHint") : t("waConnection.tokenHint")}
            className="sm:col-span-2"
          >
            <div className="relative">
              <input
                type={showToken ? "text" : "password"}
                autoComplete="off"
                dir="ltr"
                value={token}
                onChange={(e) => setToken(cleanPasted(e.target.value))}
                className={`${inputClass} pe-12 font-mono text-xs`}
                placeholder={connection.has_access_token ? t("waConnection.savedHidden") : "EAAB…"}
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute inset-y-0 end-2 my-auto grid size-8 place-items-center rounded-lg text-ink-500 hover:bg-ink-100"
                aria-label={showToken ? t("waConnection.hideToken") : t("waConnection.showToken")}
              >
                {showToken ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            {tokenLooksShort && <p className="mt-1 text-xs text-honey-800">{t("waConnection.tokenShort")}</p>}
          </FormField>
          <FormField
            label={t("waConnection.secretLabel")}
            hint={connection.has_app_secret ? t("waConnection.secretSavedHint") : t("waConnection.secretHint")}
            className="sm:col-span-2"
          >
            <input type="password" autoComplete="off" dir="ltr" value={secret} onChange={(e) => setSecret(cleanPasted(e.target.value))} className={`${inputClass} font-mono text-xs`} placeholder={connection.has_app_secret ? t("waConnection.savedHidden") : ""} />
          </FormField>
          <FormField label={t("waConnection.countryCode")} hint={t("waConnection.countryCodeHint")}>
            <CountryPicker
              value={countryOfDial(countryCode)}
              onChange={(c) => setCountryCode(getCountryCallingCode(c))}
              show="both"
              label={t("waConnection.countryCodeShort")}
            />
          </FormField>
          <FormField label={t("waConnection.messageLanguage")} hint={t("waConnection.messageLanguageHint")}>
            <select value={language} onChange={(e) => setLanguage(e.target.value as MessageLanguage)} className={inputClass}>
              <option value="en">{t("waConnection.english")}</option>
              <option value="ar">{t("waConnection.arabic")}</option>
            </select>
          </FormField>
      </fieldset>

      {error && <p className="rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-sm text-brick-800">{error}</p>}

      {canEdit && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-200 pt-4">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={saving}>
              {t("common.cancel")}
            </Button>
          )}
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? t("common.saving") : t("common.save")}
          </Button>
        </div>
      )}

      <div>
        <h3 className="mb-1 text-sm font-semibold text-ink-900">{t("waConnection.help")}</h3>
        <WhereToFind />
        <NumberInApp />
        <GoodToKnow />
      </div>
    </div>
  );
}

// ── Connected ─────────────────────────────────────────────────────────────

function ConnectedPanel({
  connection,
  onChange,
  canEdit,
  canSend,
  onEdit,
}: {
  connection: WhatsAppConnection;
  onChange: (c: WhatsAppConnection) => void;
  canEdit: boolean;
  canSend: boolean;
  onEdit: () => void;
}) {
  const { t, language } = useTranslation();
  const [to, setTo] = useState("");
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const test = async () => {
    setTesting(true);
    setResult(null);
    try {
      const r = await testConnection(to.trim() || undefined);
      const text = r.ok
        ? `${r.message}${to.trim() ? ` ${t("waConnection.helloWorldNote")}` : ""}`
        : connectionErrorText(r.code, t) || r.message;
      setResult({ ok: r.ok, text });
      onChange(r.connection);
      if (r.ok) toast.success(t("waConnection.connectedToast"));
    } catch (err) {
      setResult({ ok: false, text: plainError(err, t("waConnection.testFailed"), t) });
    } finally {
      setTesting(false);
    }
  };

  const disconnect = async () => {
    setDisconnecting(true);
    try {
      const c = await disconnectWhatsApp();
      onChange(c);
      toast.success(t("waConnection.disconnected"));
      setConfirmDisconnect(false);
    } catch (err) {
      toast.error(errorText(err, t("waConnection.disconnectFailed")));
    } finally {
      setDisconnecting(false);
    }
  };

  const isError = connection.status === "error";
  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xl font-semibold tabular-nums text-ink-900" dir="ltr">
              {connection.display_phone ?? t("waConnection.numberNotRead")}
            </div>
            <p className="mt-0.5 text-sm text-ink-500">{isError ? t("waConnection.credentialsRefused") : t("waConnection.remindersFromNumber")}</p>
          </div>
          {isError ? (
            <Badge tone="brick">{t("waConnection.needsAttention")}</Badge>
          ) : connection.status === "connected" ? (
            <Badge tone="leaf">{t("waConnection.connected")}</Badge>
          ) : (
            <Badge tone="honey">{t("waConnection.notTested")}</Badge>
          )}
        </div>

        <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
          <dt className="text-ink-500">{t("waConnection.phoneId")}</dt>
          <dd className="break-all tabular-nums text-ink-800" dir="ltr">
            {connection.phone_number_id}
          </dd>
          <dt className="text-ink-500">{t("waConnection.businessAccountId")}</dt>
          <dd className="break-all tabular-nums text-ink-800" dir="ltr">
            {connection.waba_id}
          </dd>
          <dt className="text-ink-500">{t("waConnection.accessToken")}</dt>
          <dd className="text-ink-800">{t("waConnection.savedHidden")}</dd>
          <dt className="text-ink-500">{t("waConnection.appSecret")}</dt>
          <dd className="text-ink-800">{connection.has_app_secret ? t("waConnection.savedHidden") : t("waConnection.secretNotAdded")}</dd>
          <dt className="text-ink-500">{t("waConnection.lastTest")}</dt>
          <dd className="text-ink-800">
            {connection.last_test_at
              ? `${testDay(connection.last_test_at, language)} · ${connection.last_test_ok ? t("waConnection.passed") : t("waConnection.failed")}`
              : t("waConnection.neverTested")}
          </dd>
        </dl>
        {isError && connection.last_error && (
          <p className="rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-sm text-brick-800">{connection.last_error}</p>
        )}
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button variant={isError ? "default" : "outline"} size="sm" onClick={onEdit}>
              {isError ? t("waConnection.enterNewCredentials") : t("waConnection.editIds")}
            </Button>
            <Button variant="ghost" size="sm" className="text-brick-700" onClick={() => setConfirmDisconnect(true)}>
              {t("waConnection.disconnect")}
            </Button>
          </div>
        )}

        <section className="space-y-3 border-t border-ink-200 pt-5">
          <div>
            <h3 className="text-sm font-semibold text-ink-900">{t("waConnection.testTitle")}</h3>
            <p className="mt-0.5 text-[13px] text-ink-500">{t("waConnection.testHint")}</p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <FormField label={t("waConnection.to")} className="min-w-0 flex-1 sm:max-w-xs">
              <PhoneField value={to} onChange={setTo} disabled={!canSend} defaultCountry={countryOfDial(connection.default_country_code || "961") ?? undefined} />
            </FormField>
            <Button onClick={() => void test()} disabled={!canSend || testing}>
              {testing ? t("waConnection.checking") : to.trim() ? t("waConnection.sendTest") : t("waConnection.checkConnection")}
            </Button>
          </div>
          {result && <p className={`text-sm ${result.ok ? "text-leaf-800" : "text-brick-800"}`}>{result.text}</p>}
        </section>

        <div>
          <h3 className="mb-1 text-sm font-semibold text-ink-900">{t("waConnection.help")}</h3>
          <DeliveryReceipts webhookUrl={connection.webhook_url} verifyToken={connection.verify_token} hasSecret={connection.has_app_secret} />
          <NumberInApp />
          <GoodToKnow />
          <p className="mt-3 text-xs text-ink-500">{t("waConnection.repliesInMeta")}</p>
        </div>
      </div>

      <Modal
        isOpen={confirmDisconnect}
        onClose={() => !disconnecting && setConfirmDisconnect(false)}
        title={t("waConnection.disconnectTitle").replace("{number}", connection.display_phone ?? t("waConnection.thisNumber"))}
        description={t("waConnection.disconnectDesc")}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDisconnect(false)} disabled={disconnecting}>
              {t("apptDialog.keepIt")}
            </Button>
            <Button variant="destructive" onClick={() => void disconnect()} disabled={disconnecting}>
              {disconnecting ? t("waConnection.disconnecting") : t("waConnection.disconnect")}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-ink-600">{t("waConnection.reconnectNote")}</p>
      </Modal>
    </>
  );
}
