"use client";

import { FaWhatsapp } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import { CONTACT, whatsappHref } from "@/components/marketing/site";
import { EmailMenu } from "@/components/ui/EmailMenu";
import type { PublicPlan } from "@/lib/api/subscription";

/**
 * How to pay Basmaflow and the ways to reach us, for the subscription page
 * and the paused page. With a plan chosen, the message and the email subject
 * name it, so we know which one the clinic wants. Payments are recorded on
 * Basmaflow's side, in the console.
 */
export function PayContact({
  howToPay,
  cardPayments = false,
  plan,
}: {
  howToPay: string | null;
  cardPayments?: boolean;
  plan?: PublicPlan | null;
}) {
  const { t } = useTranslation();
  const w = (key: string) => t(`settings.subscription.${key}`);
  const subject = plan ? `Basmaflow: ${plan.name}` : t("uiPayContact.subject");
  const whatsapp = whatsappHref(plan ? t("plan.wantPlan").replace("{plan}", plan.name) : subject);

  return (
    <div>
      <p className="whitespace-pre-line text-sm leading-relaxed text-ink-600">{howToPay ?? w("howToPayDefault")}</p>
      {!cardPayments && <p className="mt-2 text-xs text-ink-500">{w("cardSoon")}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <EmailMenu
          to={CONTACT.supportEmail}
          subject={subject}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          {w("contact")}
        </EmailMenu>
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-ink-200 px-4 text-sm font-semibold text-ink-700 transition-colors hover:bg-ink-50"
          >
            <FaWhatsapp className="size-4 text-ink-500" /> WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
