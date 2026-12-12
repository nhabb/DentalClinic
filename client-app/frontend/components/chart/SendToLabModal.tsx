"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FaEnvelope, FaLock, FaPaperclip, FaWhatsapp } from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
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
  const labName = labCase.lab?.name ?? "the lab";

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
      await done(`Sent to ${labName} at ${r.to}.`);
    } catch (err) {
      toast.error(errorText(err, "Could not send the email."));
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
      await done("WhatsApp is open with the message typed in: press Send there.");
    } catch (err) {
      tab?.close();
      toast.error(errorText(err, "Could not prepare the WhatsApp message."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={`Send case #${labCase.id} to ${labName}`}
      description="The case, your explanation and links to its files. The patient is named by initials only."
      maxWidth="max-w-2xl"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={!!busy}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={openWhatsApp}
            disabled={!!busy || !preview?.phone}
            title={preview?.phone ? `WhatsApp to +${preview.phone}` : "The lab has no phone number on file"}
          >
            <FaWhatsapp className="me-1.5 text-leaf-600" />
            {busy === "whatsapp" ? "Opening…" : "Open in WhatsApp"}
          </Button>
          <Button
            onClick={sendEmail}
            disabled={!!busy || !preview?.email}
            title={preview?.email ? `Email to ${preview.email}` : "The lab has no email on file"}
          >
            <FaEnvelope className="me-1.5" />
            {busy === "email" ? "Sending…" : "Send email"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 text-xs">
          <Reach icon={FaEnvelope} value={preview?.email ?? null} missing="No email on file" />
          <Reach icon={FaWhatsapp} value={preview?.phone ? `+${preview.phone}` : null} missing="No WhatsApp number" />
          {preview && (!preview.email || !preview.phone) && (
            <Link href="/admin/settings/lists?tab=lab" className="self-center text-brand-700 hover:underline">
              Add it in Settings, Lists, Lab
            </Link>
          )}
        </div>

        <label className="block text-sm font-medium text-ink-800">
          Explanation for the lab
          <textarea
            className={cn(inputClass, "mt-1.5 h-auto min-h-24 py-2.5")}
            value={note}
            maxLength={2000}
            placeholder="What the technician should know: shade details, margins, the try-in date…"
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink-800">What the lab receives</span>
            {preview && preview.files > 0 && (
              <span className="flex items-center gap-1 text-xs text-ink-500">
                <FaPaperclip className="text-[10px]" /> {preview.files} file{preview.files > 1 ? "s" : ""} as links, valid 7 days
              </span>
            )}
          </div>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-ink-200 bg-ink-50 px-3.5 py-3 font-sans text-xs leading-relaxed text-ink-800">
            {failed ? "The preview could not be loaded." : preview ? preview.text : "Loading…"}
          </pre>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-500">
            <FaLock className="text-[10px]" /> No price or cost is ever sent.
          </p>
        </div>

        {labCase.status === "ordered" && (
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={markSent} onChange={(e) => setMarkSent(e.target.checked)} />
            Mark the case as sent to the lab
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
