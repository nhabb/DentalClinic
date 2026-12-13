"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { apiFetch } from "@/lib/api/client";
import { ensureSession, sessionUserId } from "@/lib/auth/session";
import { BrandMark } from "@/components/brand/BrandMark";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import { useTranslation } from "@/lib/i18n";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const EMPTY_FORM = {
  first_name: "",
  last_name: "",
  phone: "",
  date_of_birth: "",
  gender: "",
  address: "",
  city: "",
  governate: "",
  blood_type: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  insurance_provider: "",
  insurance_policy: "",
  allergies: "",
  current_medications: "",
  medical_notes: "",
};

export type OAuthPendingProfile = typeof EMPTY_FORM;

const textareaClass = `${inputClass.replace("h-11", "min-h-20 py-2.5")} resize-y`;

/** After a first Google sign-in: the few details the clinic needs before the patient's dashboard. */
export default function CompleteProfilePage() {
  const router = useRouter();
  const { t } = useTranslation();
  const w = (key: string) => t(`patientPortal.profile.${key}`);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    // ensureSession, like every other guard: a new tab with a valid cookie
    // has no sessionStorage hints yet and gets them from /api/auth/me.
    ensureSession().then((session) => {
      if (!alive) return;
      if (!session) {
        // Arrived here without a session — go back to login
        router.replace("/login");
        return;
      }

      // Pre-fill name from Google (stored in sessionStorage by the callback)
      const raw = sessionStorage.getItem("adminUser");
      if (raw) {
        try {
          const { firstName, lastName } = JSON.parse(raw);
          setForm((prev) => ({
            ...prev,
            first_name: firstName || prev.first_name,
            last_name: lastName || prev.last_name,
          }));
        } catch {}
      }

      setIsLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError("");

    const userId = sessionUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }

    const {
      city,
      governate,
      emergency_contact_name,
      emergency_contact_phone,
      blood_type,
      allergies,
      current_medications,
      medical_notes,
      insurance_provider,
      insurance_policy,
      ...userFields
    } = form;

    try {
      const answers = await Promise.all([
        apiFetch(`/api/users/${userId}`, {
          method: "PATCH",
          body: JSON.stringify(userFields),
        }),
        apiFetch(`/api/patients/by-user/${userId}`, {
          method: "PATCH",
          body: JSON.stringify({
            city,
            governate,
            emergency_contact_name,
            emergency_contact_phone,
            blood_type: blood_type || undefined,
            allergies,
            current_medications,
            medical_notes,
            insurance_provider,
            insurance_policy,
            profile_complete: true,
          }),
        }),
      ]);
      // fetch does not reject on 4xx/5xx: a refused save must not pass for one.
      const refused = answers.find((res) => !res.ok);
      if (refused) {
        const body = await refused.json().catch(() => null);
        const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
        setError(message || w("failed"));
        setIsSaving(false);
        return;
      }

      router.replace("/patient-dashboard");
    } catch {
      setError(w("failed"));
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-ink-200 bg-card">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2" dir="ltr" lang="en">
            <BrandMark className="size-9" />
            <span className="text-lg font-semibold text-ink-900">
              Basma<span className="text-leaf-500">flow</span>
            </span>
          </Link>
          <LanguageSwitcher variant="ghost" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-ink-900">{w("title")}</h1>
        <p className="mt-1 text-sm text-ink-500">{w("subtitle")}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-8">
          {error && <p className="rounded-lg border border-brick-200 bg-brick-50 px-4 py-3 text-sm text-brick-800">{error}</p>}

          <Section title={w("personal")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={w("firstName")} required>
                <input name="first_name" value={form.first_name} onChange={handleChange} required className={inputClass} autoComplete="given-name" />
              </FormField>
              <FormField label={w("lastName")} required>
                <input name="last_name" value={form.last_name} onChange={handleChange} required className={inputClass} autoComplete="family-name" />
              </FormField>
              <FormField label={w("phone")} required>
                <input name="phone" type="tel" value={form.phone} onChange={handleChange} required className={inputClass} placeholder="+961 71 000 000" dir="ltr" autoComplete="tel" />
              </FormField>
              <FormField label={w("dob")} required>
                <input name="date_of_birth" type="date" value={form.date_of_birth} onChange={handleChange} required className={inputClass} />
              </FormField>
              <FormField label={w("gender")}>
                <select name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
                  <option value="">{w("select")}</option>
                  <option value="male">{w("male")}</option>
                  <option value="female">{w("female")}</option>
                  <option value="other">{w("other")}</option>
                </select>
              </FormField>
              <FormField label={w("bloodType")}>
                <select name="blood_type" value={form.blood_type} onChange={handleChange} className={inputClass}>
                  <option value="">{w("select")}</option>
                  {BLOOD_TYPES.map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={w("address")} className="sm:col-span-2">
                <input name="address" value={form.address} onChange={handleChange} className={inputClass} placeholder={w("addressPlaceholder")} autoComplete="street-address" />
              </FormField>
              <FormField label={w("city")}>
                <input name="city" value={form.city} onChange={handleChange} className={inputClass} />
              </FormField>
              <FormField label={w("governate")}>
                <input name="governate" value={form.governate} onChange={handleChange} className={inputClass} />
              </FormField>
            </div>
          </Section>

          <Section title={w("emergency")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={w("contactName")}>
                <input name="emergency_contact_name" value={form.emergency_contact_name} onChange={handleChange} className={inputClass} />
              </FormField>
              <FormField label={w("contactPhone")}>
                <input name="emergency_contact_phone" type="tel" value={form.emergency_contact_phone} onChange={handleChange} className={inputClass} placeholder="+961 70 000 000" dir="ltr" />
              </FormField>
            </div>
          </Section>

          <Section title={w("insurance")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={w("provider")}>
                <input name="insurance_provider" value={form.insurance_provider} onChange={handleChange} className={inputClass} />
              </FormField>
              <FormField label={w("policy")}>
                <input name="insurance_policy" value={form.insurance_policy} onChange={handleChange} className={inputClass} />
              </FormField>
            </div>
          </Section>

          <Section title={w("medical")}>
            <div className="space-y-4">
              <FormField label={w("allergies")}>
                <textarea name="allergies" value={form.allergies} onChange={handleChange} rows={2} className={textareaClass} placeholder={w("allergiesPlaceholder")} />
              </FormField>
              <FormField label={w("medications")}>
                <textarea name="current_medications" value={form.current_medications} onChange={handleChange} rows={2} className={textareaClass} />
              </FormField>
              <FormField label={w("notes")}>
                <textarea name="medical_notes" value={form.medical_notes} onChange={handleChange} rows={3} className={textareaClass} placeholder={w("notesPlaceholder")} />
              </FormField>
            </div>
          </Section>

          <div className="flex justify-end border-t border-ink-200 pt-4">
            <Button type="submit" disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? w("saving") : w("save")}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b border-ink-200 pb-2 text-[15px] font-semibold text-ink-900">{title}</h2>
      {children}
    </section>
  );
}
