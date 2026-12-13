"use client";

import { useState } from "react";
import { FaCopy, FaCheck } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { Invite } from "@/lib/types";

/**
 * A password setup link just issued. The API emails it to the person; the
 * link is shown too, so the operator can send it another way when the email
 * could not be sent or does not arrive.
 */
export function InviteLinkCard({ invite, recipient, emailed }: { invite: Invite; recipient: string; emailed: boolean }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invite.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the link is still visible to select manually.
    }
  };

  const tone = emailed
    ? { box: "border-leaf-200 bg-leaf-50", title: "text-leaf-900", text: "text-leaf-800", code: "border-leaf-200" }
    : { box: "border-honey-200 bg-honey-50", title: "text-honey-900", text: "text-honey-800", code: "border-honey-200" };

  return (
    <div className={`rounded-2xl border p-4 ${tone.box}`}>
      <p className={`text-sm font-semibold ${tone.title}`}>
        {emailed ? `Password link emailed to ${recipient}` : `The email to ${recipient} could not be sent`}
      </p>
      <p className={`mt-0.5 text-xs ${tone.text}`}>
        {emailed
          ? "If it does not arrive, copy the link below and send it another way."
          : "Copy the link below and send it to them yourself."}{" "}
        It opens the clinic app and expires on {formatDate(invite.expires_at)}.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <code className={`min-w-0 flex-1 truncate rounded-xl border bg-white px-3 py-2 text-xs text-ink-800 ${tone.code}`}>
          {invite.link}
        </code>
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {copied ? <FaCheck /> : <FaCopy />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}
