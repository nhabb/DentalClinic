"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { FormField, inputClass } from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/Switch";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { useTranslation } from "@/lib/i18n";
import { deleteEmailSettings, saveEmailSettings, testEmail, type EmailSettings, type EmailSettingsInput } from "@/lib/api/whatsapp";
import { EmailGoodToKnow, EmailTroubles, GmailSteps, HostingSteps, OutlookSteps, WhichOption } from "./EmailHelp";

/*
 * Email as a second channel. The clinic gives the name patients see as the
 * sender and where a reply should go; by default the platform's mail server
 * sends on its behalf. A clinic with its own mail server (Google Workspace,
 * Outlook, the hosting provider) can send from its own address instead: the
 * password is sealed on the API and never shown again. A test email proves
 * the setup before any reminder uses it.
 */

interface Props {
  email: EmailSettings;
  onChange: (e: EmailSettings) => void;
  canEdit: boolean;
  canSend: boolean;
}

/** When the last test ran, in the page's language (Beirut time). */
const testDay = (at: string, language: string) =>
  new Date(at).toLocaleDateString(language, { timeZone: "Asia/Beirut", year: "numeric", month: "short", day: "numeric" });

export function EmailCard({ email, onChange, canEdit, canSend }: Props) {
  const [editing, setEditing] = useState(!email.configured);
  useEffect(() => {
    if (!email.configured) setEditing(true);
  }, [email.configured]);
  if (editing || !email.configured) {
    return (
      <EmailForm
        email={email}
        canEdit={canEdit}
        onSaved={(e) => {
          onChange(e);
          setEditing(false);
        }}
        onCancel={email.configured ? () => setEditing(false) : undefined}
      />
    );
  }
  return <EmailPanel email={email} onChange={onChange} canEdit={canEdit} canSend={canSend} onEdit={() => setEditing(true)} />;
}

function EmailForm({ email, canEdit, onSaved, onCancel }: { email: EmailSettings; canEdit: boolean; onSaved: (e: EmailSettings) => void; onCancel?: () => void }) {
  const { t } = useTranslation();
  const [fromName, setFromName] = useState(email.from_name ?? "");
  const [replyTo, setReplyTo] = useState(email.reply_to ?? "");
  const [own, setOwn] = useState(!!email.smtp_host);
  const [fromEmail, setFromEmail] = useState(email.from_email ?? "");
  const [host, setHost] = useState(email.smtp_host ?? "");
  const [port, setPort] = useState(email.smtp_port ? String(email.smtp_port) : "587");
  const [secure, setSecure] = useState(email.smtp_secure);
  const [user, setUser] = useState(email.smtp_user ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setError("");
    if (!fromName.trim()) return setError(t("waEmail.fromNameMissing"));
    if (own && !host.trim()) return setError(t("waEmail.hostMissing"));
    if (own && !fromEmail.trim()) return setError(t("waEmail.fromEmailMissing"));
    const input: EmailSettingsInput = {
      from_name: fromName.trim(),
      ...(replyTo.trim() ? { reply_to: replyTo.trim() } : {}),
      ...(own
        ? {
            smtp_host: host.trim(),
            smtp_port: Number(port) || 587,
            smtp_secure: secure,
            from_email: fromEmail.trim(),
            ...(user.trim() ? { smtp_user: user.trim() } : {}),
            ...(password ? { smtp_password: password } : {}),
          }
        : {}),
    };
    setSaving(true);
    try {
      const saved = await saveEmailSettings(input);
      toast.success(t("waEmail.saved"));
      onSaved(saved);
    } catch (err) {
      setError(errorText(err, t("waEmail.saveFailed")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
        {!email.uses_platform_mail && !email.configured && (
          <p className="rounded-lg border border-honey-200 bg-honey-50 px-3 py-2 text-[13px] text-honey-800">
            {t("waEmail.noPlatformMail")}
          </p>
        )}
        <fieldset disabled={!canEdit || saving} className="grid gap-4 sm:grid-cols-2">
          <FormField label={t("waEmail.senderName")} required hint={t("waEmail.senderNameHint")}>
            <input value={fromName} onChange={(e) => setFromName(e.target.value)} className={inputClass} maxLength={80} />
          </FormField>
          <FormField label={t("waEmail.repliesGoTo")} hint={t("waEmail.repliesHint")}>
            <input type="email" value={replyTo} onChange={(e) => setReplyTo(e.target.value)} className={inputClass} dir="ltr" placeholder={t("waEmail.replyPlaceholder")} />
          </FormField>
          <div className="sm:col-span-2">
            <Switch checked={own} onChange={setOwn} label={t("waEmail.ownServer")} description={t("waEmail.ownServerDesc")} />
          </div>
          {own && (
            <>
              <FormField label={t("waEmail.senderAddress")} required hint={t("waEmail.senderAddressHint")}>
                <input type="email" value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} className={inputClass} dir="ltr" placeholder={t("waEmail.senderPlaceholder")} />
              </FormField>
              <FormField label={t("waEmail.mailServer")} required hint={t("waEmail.mailServerHint")}>
                <input value={host} onChange={(e) => setHost(e.target.value)} className={inputClass} dir="ltr" />
              </FormField>
              <FormField label={t("waEmail.port")} hint={t("waEmail.portHint")}>
                <input type="number" min={1} max={65535} value={port} onChange={(e) => setPort(e.target.value)} className={cn(inputClass, "w-32")} />
              </FormField>
              <div className="flex items-end pb-1">
                <Switch checked={secure} onChange={setSecure} label={t("waEmail.tlsFirstByte")} size="sm" />
              </div>
              <FormField label={t("waEmail.login")} hint={t("waEmail.loginHint")}>
                <input value={user} onChange={(e) => setUser(e.target.value)} className={inputClass} dir="ltr" autoComplete="off" />
              </FormField>
              <FormField label={t("login.password")} hint={email.has_smtp_password ? t("waEmail.passwordSavedHint") : t("waEmail.passwordHint")}>
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className={cn(inputClass, "pe-10")} dir="ltr" autoComplete="new-password" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute inset-y-0 end-2 text-ink-400 hover:text-ink-700" aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}>
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </FormField>
            </>
          )}
        </fieldset>
        {error && <p className="rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-sm text-brick-800">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-200 pt-4">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={saving}>
              {t("common.cancel")}
            </Button>
          )}
          <Button onClick={() => void save()} disabled={!canEdit || saving}>
            {saving ? t("common.saving") : t("waEmail.saveSender")}
          </Button>
        </div>
        <div>
          <h3 className="mb-1 text-sm font-semibold text-ink-900">{t("waConnection.help")}</h3>
          <WhichOption platformAvailable={email.uses_platform_mail} />
          <GmailSteps />
          <OutlookSteps />
          <HostingSteps />
          <EmailTroubles />
        </div>
    </div>
  );
}

function EmailPanel({ email, onChange, canEdit, canSend, onEdit }: { email: EmailSettings; onChange: (e: EmailSettings) => void; canEdit: boolean; canSend: boolean; onEdit: () => void }) {
  const { t, language } = useTranslation();
  const [to, setTo] = useState(email.reply_to ?? "");
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);

  const runTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      const r = await testEmail(to.trim() || undefined);
      setResult({ ok: r.ok, text: r.message });
      onChange(r.email);
    } catch (err) {
      setResult({ ok: false, text: errorText(err, t("waEmail.testFailed")) });
    } finally {
      setTesting(false);
    }
  };
  const toggle = async (enabled: boolean) => {
    try {
      onChange(await saveEmailSettings({ from_name: email.from_name ?? "", ...(email.reply_to ? { reply_to: email.reply_to } : {}), enabled }));
      toast.success(enabled ? t("waEmail.remindersOn") : t("waEmail.remindersPaused"));
    } catch (err) {
      toast.error(errorText(err, t("waEmail.changeFailed")));
    }
  };
  const remove = async () => {
    setRemoving(true);
    try {
      onChange(await deleteEmailSettings());
      toast.success(t("waEmail.removed"));
      setConfirmRemove(false);
    } catch (err) {
      toast.error(errorText(err, t("waEmail.removeFailed")));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-ink-700">{email.uses_platform_mail
                ? t("waEmail.viaPlatform")
                : t("waEmail.viaOwn").replace("{from}", email.from_email ?? "").replace("{host}", email.smtp_host ?? "")}</p>
            {email.dry_run && <p className="mt-1 text-[13px] text-honey-800">{t("waEmail.testMode")}</p>}
          </div>
          <Switch checked={email.enabled} onChange={(v) => void toggle(v)} disabled={!canEdit} label={t("waEmail.sendReminderEmails")} size="sm" />
        </div>
        <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
          <dt className="text-ink-500">{t("waEmail.senderName")}</dt>
          <dd className="text-ink-900">{email.from_name}</dd>
          <dt className="text-ink-500">{t("waEmail.repliesGoTo")}</dt>
          <dd className="text-ink-900" dir="ltr">
            {email.reply_to ?? t("waEmail.platformDefault")}
          </dd>
          <dt className="text-ink-500">{t("waConnection.lastTest")}</dt>
          <dd className={cn(email.last_test_at && !email.last_test_ok ? "text-brick-800" : "text-ink-900")}>
            {email.last_test_at
              ? `${testDay(email.last_test_at, language)} · ${email.last_test_ok ? t("waConnection.passed") : t("waConnection.failed")}${!email.last_test_ok && email.last_error ? `: ${email.last_error}` : ""}`
              : t("waConnection.neverTested")}
          </dd>
        </dl>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={onEdit}>
              {t("common.edit")}
            </Button>
            <Button variant="ghost" size="sm" className="text-brick-700" onClick={() => setConfirmRemove(true)}>
              {t("common.remove")}
            </Button>
          </div>
        )}
        <section className="space-y-3 border-t border-ink-200 pt-5">
          <h3 className="text-sm font-semibold text-ink-900">{t("waEmail.sendTestTitle")}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <input type="email" value={to} onChange={(e) => setTo(e.target.value)} className={cn(inputClass, "max-w-xs")} dir="ltr" placeholder={t("waEmail.testPlaceholder")} disabled={!canSend || testing} aria-label={t("waEmail.testTo")} />
            <Button onClick={() => void runTest()} disabled={!canSend || testing || !to.trim()}>
              {testing ? t("auth.sending") : t("waEmail.sendTest")}
            </Button>
          </div>
          {result && <p className={cn("text-sm", result.ok ? "text-leaf-800" : "text-brick-800")}>{result.text}</p>}
        </section>
        <div>
          <h3 className="mb-1 text-sm font-semibold text-ink-900">{t("waConnection.help")}</h3>
          <EmailGoodToKnow />
          <EmailTroubles />
          {!email.uses_platform_mail && (
            <>
              <GmailSteps />
              <OutlookSteps />
              <HostingSteps />
            </>
          )}
        </div>
      {confirmRemove && (
        <Modal isOpen onClose={() => !removing && setConfirmRemove(false)} title={t("waEmail.removeTitle")} description={t("waEmail.removeDesc")} maxWidth="max-w-md"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmRemove(false)} disabled={removing}>
                {t("apptDialog.keepIt")}
              </Button>
              <Button variant="destructive" onClick={() => void remove()} disabled={removing}>
                {removing ? t("waEmail.removing") : t("common.remove")}
              </Button>
            </div>
          }
        >
          <p className="text-sm text-ink-700">{t("waEmail.passwordDeleted")}</p>
        </Modal>
      )}
    </div>
  );
}
