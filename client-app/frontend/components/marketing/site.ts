/**
 * Contact details the marketing page links to, in one place.
 *
 * `whatsapp` is the number in international format, digits only
 * (961 + the number without its leading 0, e.g. "96170123456"). While it is
 * empty the demo buttons fall back to email, so the page never shows a
 * WhatsApp button that goes nowhere.
 */
export const CONTACT = {
  email: "contact@basmaflow.com",
  supportEmail: "support@basmaflow.com",
  whatsapp: "",
} as const;

/** A wa.me link that opens a chat with `text` typed in, or null without a number. */
export function whatsappHref(text: string): string | null {
  return CONTACT.whatsapp
    ? `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`
    : null;
}

export function emailHref(subject: string, address: string = CONTACT.email): string {
  return `mailto:${address}?subject=${encodeURIComponent(subject)}`;
}

/** Gmail's compose window in the browser, addressed and with the subject typed in. */
export function gmailHref(subject: string, address: string = CONTACT.email): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}&su=${encodeURIComponent(subject)}`;
}

/** Outlook on the web's compose window, addressed and with the subject typed in. */
export function outlookHref(subject: string, address: string = CONTACT.email): string {
  return `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(address)}&subject=${encodeURIComponent(subject)}`;
}

/** In-page sections, in the order they appear; the nav and footer link to them. */
export const SECTIONS = {
  features: "features",
  flow: "how-it-works",
  security: "security",
  pricing: "pricing",
  faq: "faq",
} as const;
