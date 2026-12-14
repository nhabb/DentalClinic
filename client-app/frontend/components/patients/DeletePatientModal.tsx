"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { confirmPasswordHeaders } from "@/components/billing/PasswordConfirmModal";
import { apiFetch } from "@/lib/api/client";
import { useTranslation } from "@/lib/i18n";

/** GET /patients/:id/deletion-preview: what deleting the patient takes with it. */
interface DeletionPreview {
  patient: { id: number; name: string };
  blocked: { invoices: number; payments: number } | null;
  deletes: {
    appointments: number;
    chart_entries: number;
    documents: number;
    lab_cases: number;
    outside_doctor_consultations: number;
    quotes: number;
    files: number;
  };
  keeps: { reminder_messages: number };
}

/**
 * Deleting a patient, in two steps on one dialog: first what goes for good
 * and what stays (counted by the API), then the person's own password, which
 * the API checks before deleting anything. A patient with invoices or
 * payments cannot be deleted; the dialog says so and asks for no password.
 */
export function DeletePatientModal({
  patientId,
  onClose,
  onDeleted,
}: {
  /** Null = closed. */
  patientId: number | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { t } = useTranslation();
  const w = (key: string) => t(`patients.deletion.${key}`);
  const [preview, setPreview] = useState<DeletionPreview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPreview(null);
    setLoadError("");
    setPassword("");
    setError("");
    if (patientId === null) return;
    let alive = true;
    apiFetch(`/api/patients/${patientId}/deletion-preview`)
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!alive) return;
        if (res.ok) setPreview(body);
        else setLoadError(body?.message || w("failed"));
      })
      .catch(() => alive && setLoadError(w("failed")));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  const remove = async () => {
    if (!preview || !password) return;
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch(`/api/patients/${preview.patient.id}`, {
        method: "DELETE",
        headers: confirmPasswordHeaders(password),
      });
      if (res.ok) {
        onDeleted();
        return;
      }
      const body = await res.json().catch(() => null);
      setError(body?.message || w("failed"));
    } catch {
      setError(w("failed"));
    } finally {
      setBusy(false);
    }
  };

  const d = preview?.deletes;
  const lines: [string, number][] = d
    ? [
        ["appointments", d.appointments],
        ["chart", d.chart_entries],
        ["documents", d.documents],
        ["labCases", d.lab_cases],
        ["consultations", d.outside_doctor_consultations],
        ["quotes", d.quotes],
        ["files", d.files],
      ]
    : [];

  return (
    <Modal
      isOpen={patientId !== null}
      onClose={busy ? () => undefined : onClose}
      title={w("title").replace("{name}", preview?.patient.name ?? "")}
    >
      {!preview && !loadError && <LoadingSpinner label={w("checking")} />}
      {loadError && <p className="rounded-lg bg-brick-50 px-3 py-2 text-sm text-brick-700">{loadError}</p>}

      {preview?.blocked && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-700">
            {w("blocked")
              .replace("{invoices}", String(preview.blocked.invoices))
              .replace("{payments}", String(preview.blocked.payments))}
          </p>
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              {t("common.close")}
            </Button>
          </div>
        </div>
      )}

      {preview && !preview.blocked && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void remove();
          }}
        >
          <section>
            <h3 className="text-sm font-semibold text-brick-800">{w("deletes")}</h3>
            <ul className="mt-1.5 space-y-1 text-sm text-ink-700">
              <li>{w("account")}</li>
              {lines
                .filter(([, n]) => n > 0)
                .map(([key, n]) => (
                  <li key={key} className="tabular-nums">
                    {w(key).replace("{n}", String(n))}
                  </li>
                ))}
            </ul>
          </section>
          <section>
            <h3 className="text-sm font-semibold text-ink-900">{w("keeps")}</h3>
            <ul className="mt-1.5 space-y-1 text-sm text-ink-600">
              {preview.keeps.reminder_messages > 0 && (
                <li>{w("messages").replace("{n}", String(preview.keeps.reminder_messages))}</li>
              )}
              <li>{w("auditKept")}</li>
            </ul>
          </section>
          <FormField label={w("password")} hint={w("passwordHint")}>
            <input
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </FormField>
          {error && <p className="rounded-lg bg-brick-50 px-3 py-2 text-sm text-brick-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" variant="destructive" disabled={busy || !password}>
              {busy ? w("deleting") : w("confirm")}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** Deleting several patients: what goes, in words, and the password once for all of them. */
export function DeletePatientsModal({
  count,
  open,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  count: number;
  open: boolean;
  busy: boolean;
  error: string;
  onConfirm: (password: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const w = (key: string) => t(`patients.deletion.${key}`);
  const [password, setPassword] = useState("");
  useEffect(() => {
    if (!open) setPassword("");
  }, [open]);

  return (
    <Modal isOpen={open} onClose={busy ? () => undefined : onClose} title={w("bulkTitle").replace("{n}", String(count))}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (password) onConfirm(password);
        }}
      >
        <p className="text-sm leading-relaxed text-ink-700">{w("bulkText")}</p>
        <p className="text-sm text-ink-600">{w("auditKept")}</p>
        <FormField label={w("password")} hint={w("passwordHint")}>
          <input
            type="password"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </FormField>
        {error && <p className="rounded-lg bg-brick-50 px-3 py-2 text-sm text-brick-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" variant="destructive" disabled={busy || !password}>
            {busy ? w("deleting") : w("confirm")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
