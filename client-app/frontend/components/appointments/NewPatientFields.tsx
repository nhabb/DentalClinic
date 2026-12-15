"use client";

import { useEffect, useState } from "react";
import { FaUserPlus } from "react-icons/fa";
import { FormField, inputClass } from "@/components/ui/FormField";
import { useDebounced } from "@/lib/api/paged";
import { searchPatients, type PatientOption } from "@/lib/api/appointments";
import { PhoneField } from "@/components/ui/PhoneField";
import { useTranslation } from "@/lib/i18n";
import { parsePhoneNumberFromString } from "libphonenumber-js";

/** Someone new, as typed: enough to book them, nothing more. */
export interface NewPatientDraft {
  first: string;
  last: string;
  phone: string;
}

const PHONE_SHAPE = /^\+?[\d\s().-]+$/;
const digitsOf = (value: string) => value.replace(/\D/g, "");

/**
 * Why the draft cannot be saved yet, or null: a word key (newPatient.*) for
 * t(). The API checks the same (6 to 20 digits).
 */
export function draftProblem(d: NewPatientDraft): string | null {
  if (!d.first.trim() || !d.last.trim()) return "newPatient.needName";
  const phone = d.phone.trim();
  const digits = digitsOf(phone).length;
  if (!phone) return "newPatient.needPhone";
  if (!PHONE_SHAPE.test(phone) || digits < 6 || digits > 20) return "newPatient.phoneDigits";
  return null;
}

/** What was typed in the search, as a starting draft: a number goes to the phone, words to the name. */
export function draftFrom(query: string): NewPatientDraft {
  const q = query.trim();
  if (q && PHONE_SHAPE.test(q) && digitsOf(q).length >= 3) return { first: "", last: "", phone: q };
  const [first = "", ...rest] = q.split(/\s+/).filter(Boolean);
  return { first, last: rest.join(" "), phone: "" };
}

/**
 * A new patient's name and phone, typed in the appointment form: they are
 * added when the appointment is saved, and the rest of their file is filled
 * in when they come in. A phone that is already a patient's is pointed out,
 * so nobody is added twice.
 */
export function NewPatientFields({
  value,
  onChange,
  onCancel,
  onUseExisting,
}: {
  value: NewPatientDraft;
  onChange: (next: NewPatientDraft) => void;
  onCancel: () => void;
  onUseExisting: (patient: PatientOption) => void;
}) {
  const { t } = useTranslation();
  const phone = useDebounced(value.phone.trim(), 350);
  const [same, setSame] = useState<PatientOption[]>([]);

  useEffect(() => {
    const digits = digitsOf(phone);
    if (digits.length < 6) {
      setSame([]);
      return;
    }
    let alive = true;
    // The number within its country ("70123456"): numbers saved before the
    // country picker have no dialling code, and the search matches either.
    searchPatients(parsePhoneNumberFromString(phone)?.nationalNumber ?? digits)
      .then((found) => alive && setSame(found.filter((p) => digitsOf(p.phone).endsWith(digits.slice(-6)))))
      .catch(() => alive && setSame([]));
    return () => {
      alive = false;
    };
  }, [phone]);

  return (
    <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/40 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <FaUserPlus className="text-brand-600" /> {t("newPatient.title")}
        </p>
        <button type="button" onClick={onCancel} className="text-xs font-semibold text-brand-700 hover:underline">
          {t("newPatient.findExisting")}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label={t("newPatient.firstName")} required>
          <input
            value={value.first}
            maxLength={100}
            autoFocus
            onChange={(e) => onChange({ ...value, first: e.target.value })}
            className={inputClass}
          />
        </FormField>
        <FormField label={t("newPatient.lastName")} required>
          <input
            value={value.last}
            maxLength={100}
            onChange={(e) => onChange({ ...value, last: e.target.value })}
            className={inputClass}
          />
        </FormField>
      </div>
      <FormField label={t("newPatient.phone")} required>
        <PhoneField value={value.phone} onChange={(v) => onChange({ ...value, phone: v })} />
      </FormField>
      {same.length > 0 && (
        <div className="rounded-lg bg-honey-50 px-3 py-2 text-xs text-honey-800">
          <p className="font-semibold">{t("newPatient.alreadyPatient")}</p>
          <ul className="mt-1 space-y-1">
            {same.slice(0, 3).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">
                  {p.name} <span dir="ltr">· {p.phone}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onUseExisting(p)}
                  className="shrink-0 font-semibold text-brand-700 hover:underline"
                >
                  {t("newPatient.bookThem")}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-ink-500">{t("newPatient.note")}</p>
    </div>
  );
}
