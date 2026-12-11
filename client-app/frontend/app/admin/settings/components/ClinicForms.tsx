"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { FaImage } from "react-icons/fa";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField, inputClass } from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { ReadOnlyNote } from "@/components/settings/SettingsSection";
import { useTranslation } from "@/lib/i18n";
import { resetClinicIdentity } from "@/lib/clinic";
import {
  orNull,
  updateClinicProfile,
  updateOrganization,
  uploadClinicLogo,
  type ClinicProfile,
  type Organization,
} from "@/lib/api/settings";

const textareaClass = inputClass.replace("h-11", "min-h-24 py-2.5");

function timezones(current: string): string[] {
  let zones: string[] = [];
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {}
  return zones.includes(current) ? zones : [current, ...zones];
}

// ── Clinic details (the organization) ─────────────────────────────────────────

export function ClinicDetailsForm({
  org,
  canEdit,
  onSaved,
}: {
  org: Organization;
  canEdit: boolean;
  onSaved: (org: Organization) => void;
}) {
  const { t } = useTranslation();
  const formFrom = (o: Organization) => ({
    name: o.name,
    legal_name: o.legal_name ?? "",
    email: o.email ?? "",
    phone: o.phone ?? "",
    website_url: o.website_url ?? "",
    description: o.description ?? "",
    timezone: o.timezone,
    currency: o.currency,
  });
  const [form, setForm] = useState(() => formFrom(org));
  const [saving, setSaving] = useState(false);
  type Field = keyof typeof form;
  const set = (field: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await updateOrganization({
        name: form.name.trim(),
        legal_name: orNull(form.legal_name),
        email: orNull(form.email),
        phone: orNull(form.phone),
        website_url: orNull(form.website_url),
        description: orNull(form.description),
        timezone: form.timezone,
        currency: form.currency.trim().toUpperCase(),
      });
      onSaved(saved);
      setForm(formFrom(saved));
      // Headers show the clinic name from /auth/me; let them ask again.
      resetClinicIdentity();
      toast.success(t("settings.saved"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("settings.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardBody>
        {!canEdit && (
          <div className="mb-4">
            <ReadOnlyNote>{t("settings.readOnly")}</ReadOnlyNote>
          </div>
        )}
        <form onSubmit={save}>
          <fieldset disabled={!canEdit || saving} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label={t("settings.clinicName")} required>
              <input className={inputClass} value={form.name} onChange={set("name")} maxLength={150} required />
            </FormField>
            <FormField label={t("settings.legalName")}>
              <input className={inputClass} value={form.legal_name} onChange={set("legal_name")} maxLength={200} />
            </FormField>
            <FormField label={t("settings.email")}>
              <input className={inputClass} type="email" value={form.email} onChange={set("email")} maxLength={255} />
            </FormField>
            <FormField label={t("settings.phone")}>
              <input className={inputClass} type="tel" value={form.phone} onChange={set("phone")} maxLength={30} />
            </FormField>
            <FormField label={t("settings.website")} className="sm:col-span-2">
              <input className={inputClass} value={form.website_url} onChange={set("website_url")} maxLength={500} />
            </FormField>
            <FormField label={t("settings.about")} className="sm:col-span-2">
              <textarea
                className={textareaClass}
                value={form.description}
                onChange={set("description")}
                maxLength={2000}
              />
            </FormField>
            <FormField label={t("settings.timezone")}>
              <select className={inputClass} value={form.timezone} onChange={set("timezone")}>
                {timezones(org.timezone).map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t("settings.currency")} hint={t("settings.currencyHint")}>
              <input
                className={inputClass}
                value={form.currency}
                onChange={set("currency")}
                minLength={3}
                maxLength={3}
                pattern="[A-Za-z]{3}"
                required
              />
            </FormField>
          </fieldset>
          {canEdit && (
            <div className="mt-5 flex justify-end border-t border-ink-200/70 pt-4">
              <Button type="submit" disabled={saving || !form.name.trim()}>
                {saving ? t("common.saving") : t("settings.saveChanges")}
              </Button>
            </div>
          )}
        </form>
      </CardBody>
    </Card>
  );
}

// ── Address, opening hours and logo (the clinic profile) ──────────────────────

export function LocationForm({
  profile,
  canEdit,
  onSaved,
}: {
  profile: ClinicProfile;
  canEdit: boolean;
  onSaved: (profile: ClinicProfile) => void;
}) {
  const { t } = useTranslation();
  const [address, setAddress] = useState(profile.address ?? "");
  const [hours, setHours] = useState(profile.opening_hours ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(
        await updateClinicProfile({
          address: orNull(address),
          opening_hours: orNull(hours),
        }),
      );
      toast.success(t("settings.saved"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("settings.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      onSaved(await uploadClinicLogo(file));
      toast.success(t("settings.logoUpdated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("settings.saveFailed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {!canEdit && <ReadOnlyNote>{t("settings.readOnly")}</ReadOnlyNote>}
      <Card>
        <CardBody>
          <form onSubmit={save}>
            <fieldset disabled={!canEdit || saving} className="flex flex-col gap-4">
              <FormField label={t("settings.address")}>
                <textarea
                  className={textareaClass}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={500}
                />
              </FormField>
              <FormField label={t("settings.openingHours")} hint={t("settings.openingHoursHint")}>
                <textarea
                  className={textareaClass}
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  maxLength={500}
                />
              </FormField>
            </fieldset>
            {canEdit && (
              <div className="mt-5 flex justify-end border-t border-ink-200/70 pt-4">
                <Button type="submit" disabled={saving}>
                  {saving ? t("common.saving") : t("settings.saveChanges")}
                </Button>
              </div>
            )}
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-ink-200 bg-ink-50">
              {profile.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.logo_url} alt={t("settings.logo")} className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="flex flex-col items-center gap-2 text-xs text-ink-400">
                  <FaImage className="size-6" />
                  {t("settings.noLogo")}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-900">{t("settings.logo")}</p>
              <p className="mt-0.5 text-xs text-ink-500">{t("settings.logoHint")}</p>
              {canEdit && (
                <>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={upload}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    disabled={uploading}
                    onClick={() => fileInput.current?.click()}
                  >
                    {uploading
                      ? t("common.saving")
                      : profile.logo_url
                        ? t("settings.replaceLogo")
                        : t("settings.uploadLogo")}
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
