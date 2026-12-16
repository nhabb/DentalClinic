"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FaEnvelope, FaLock, FaPaperclip, FaWhatsapp } from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { errorText } from "@/lib/api/request";
import { previewLabSend, sendLabCase, type LabCase, type LabSendPreview } from "@/lib/api/work-case";

/**
 * Sends a lab case to its lab: the case details, the doctor's explanation and
 * links to the scans and photos (valid 7 days), with the patient named by
 * initials only. By email from the clinic, or by opening WhatsApp on the
 * lab's number with the message typed in, for staff to press Send. The
 * preview is the exact message, read back from the API.
 */
export function SendToLabModal({
  labCase,
  open,
  onClose,
  onSent,
}: {
  labCase: LabCase;
  open: boolean;
  onClose: () => void;
  onSent: () => Promise<void> | void;
}) {
  const [note, setNote] = useState("");
  const [markSent, setMarkSent] = useState(true);
  const [preview, setPreview] = useState<LabSendPreview | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<"email" | "whatsapp" | null>(null);
  const { t } = useTranslation();
  const labName = labCase.lab?.name ?? t("pfLabSend.theLab");

  // The message as the lab will read it: at once on open, then once typing pauses.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    const timer = setTimeout(
      () => {
        previewLabSend(labCase.id, note)
          .then((p) => alive && (setPreview(p), setFailed(false)))
          .catch(() => alive && setFailed(true));
      },
      note ? 600 : 0,
    );
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [open, note, labCase.id]);

  const done = async (said: string) => {
    toast.success(said);
    setNote("");
    await onSent();
    onClose();
  };

  const sendEmail = async () => {
    setBusy("email");
    try {
      const r = await sendLabCase(labCase.id, { channel: "email", note, mark_sent: markSent });
      await done(t("pfLabSend.sentTo").replace("{lab}", labName).replace("{to}", r.to));
    } catch (err) {
      toast.error(errorText(err, t("pfLabSend.emailFailed")));
    } finally {
      setBusy(null);
    }
  };

  const openWhatsApp = async () => {
    // Opened now, while the click still counts as the user's: a window opened
    // after the request returns would be blocked as a pop-up.
    const tab = window.open("", "_blank");
    setBusy("whatsapp");
    try {
      const r = await sendLabCase(labCase.id, { channel: "whatsapp", note, mark_sent: markSent });
      if (tab && r.url) tab.location.href = r.url;
      else if (r.url) window.location.href = r.url;
      await done(t("pfLabSend.whatsappOpen"));
    } catch (err) {
      tab?.close();
      toast.error(errorText(err, t("pfLabSend.whatsappFailed")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={t("pfLabSend.title").replace("{id}", String(labCase.id)).replace("{lab}", labName)}
      description={t("pfLabSend.description")}
      maxWidth="max-w-2xl"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={!!busy}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="outline"
            onClick={openWhatsApp}
            disabled={!!busy || !preview?.phone}
            title={preview?.phone ? t("pfLabSend.whatsappTo").replace("{phone}", `+${preview.phone}`) : t("pfLabSend.noPhone")}
          >
            <FaWhatsapp className="me-1.5 text-leaf-600" />
            {busy === "whatsapp" ? t("pfLabSend.opening") : t("pfLabSend.openWhatsApp")}
          </Button>
          <Button
            onClick={sendEmail}
            disabled={!!busy || !preview?.email}
            title={preview?.email ? t("pfLabSend.emailTo").replace("{email}", preview.email) : t("pfLabSend.noEmail")}
          >
            <FaEnvelope className="me-1.5" />
            {busy === "email" ? t("auth.sending") : t("pfLabSend.sendEmail")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 text-xs">
          <Reach icon={FaEnvelope} value={preview?.email ?? null} missing={t("pfLabSend.noEmailChip")} />
          <Reach icon={FaWhatsapp} value={preview?.phone ? `+${preview.phone}` : null} missing={t("pfLabSend.noWhatsApp")} />
          {preview && (!preview.email || !preview.phone) && (
            <Link href="/admin/settings/lists?tab=lab" className="self-center text-brand-700 hover:underline">
              {t("pfLabSend.addInSettings")}
            </Link>
          )}
        </div>

        <label className="block text-sm font-medium text-ink-800">
          {t("pfLabSend.explanation")}
          <textarea
            className={cn(inputClass, "mt-1.5 h-auto min-h-24 py-2.5")}
            value={note}
            maxLength={2000}
            placeholder={t("pfLabSend.explanationPlaceholder")}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink-800">{t("pfLabSend.receives")}</span>
            {preview && preview.files > 0 && (
              <span className="flex items-center gap-1 text-xs text-ink-500">
                <FaPaperclip className="text-[10px]" />{" "}
                {preview.files > 1
                  ? t("pfLabSend.filesLinksMany").replace("{n}", String(preview.files))
                  : t("pfLabSend.filesLinksOne")}
              </span>
            )}
          </div>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-ink-200 bg-ink-50 px-3.5 py-3 font-sans text-xs leading-relaxed text-ink-800">
            {failed ? t("pfLabSend.previewFailed") : preview ? preview.text : t("common.loading")}
          </pre>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-500">
            <FaLock className="text-[10px]" /> {t("pfLabSend.noPrice")}
          </p>
        </div>

        {labCase.status === "ordered" && (
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={markSent} onChange={(e) => setMarkSent(e.target.checked)} />
            {t("pfLabSend.markSent")}
          </label>
        )}
      </div>
    </Modal>
  );
}

function Reach({
  icon: Icon,
  value,
  missing,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string | null;
  missing: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1",
        value ? "border-ink-200 bg-white text-ink-700" : "border-dashed border-honey-300 bg-honey-50 text-honey-800",
      )}
    >
      <Icon className="text-[11px]" />
      {value ?? missing}
    </span>
  );
}
