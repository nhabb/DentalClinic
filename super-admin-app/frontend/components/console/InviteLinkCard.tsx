"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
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
    if (!invite.link) return;
    try {
      await navigator.clipboard.writeText(invite.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the link is still visible to select manually.
    }
  };

  // A person already in other clinics: the link sets their shared password and
  // went to their inbox only, so it is not shown here.
  if (!invite.link) {
    return (
      <div className="rounded-lg border border-ink-200 bg-card p-4">
        <p className="flex items-center gap-2 text-sm font-medium text-ink-900">
          <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${emailed ? "bg-leaf-500" : "bg-honey-500"}`} />
          {emailed ? `Password link emailed to ${recipient}` : `The email to ${recipient} could not be sent`}
        </p>
        <p className="mt-1 text-[13px] text-ink-500">
          They already use Basmaflow with other clinics, so the link sets their one password for all of them and is
          not shown here. {emailed ? "" : "Send it again once email works."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-ink-200 bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-ink-900">
        <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${emailed ? "bg-leaf-500" : "bg-honey-500"}`} />
        {emailed ? `Password link emailed to ${recipient}` : `The email to ${recipient} could not be sent`}
      </p>
      <p className="mt-1 text-[13px] text-ink-500">
        {emailed ? "If it does not arrive, copy the link and send it another way." : "Copy the link and send it to them yourself."}{" "}
        It opens the clinic app and expires on {formatDate(invite.expires_at)}.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-md border border-ink-200 bg-ink-50 px-3 py-1.5 text-xs text-ink-800">
          {invite.link}
        </code>
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}
