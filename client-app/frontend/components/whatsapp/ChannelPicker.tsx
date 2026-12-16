"use client";

import { FaEnvelope, FaWhatsapp } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import type { Channels } from "@/lib/api/whatsapp";

/*
 * How a reminder goes out: by WhatsApp, by email, or both. Two toggles that
 * can never both be off (a reminder with no channel is just switched off).
 */

/** The channels in words (i18n keys). */
export const CHANNEL_WORDS: Record<Channels, string> = {
  whatsapp: "remChannel.whatsapp",
  email: "remChannel.email",
  both: "remChannel.both",
};

export function ChannelPicker({ value, onChange, disabled, size = "sm" }: { value: Channels; onChange: (next: Channels) => void; disabled?: boolean; size?: "sm" | "md" }) {
  const { t } = useTranslation();
  const wa = value === "whatsapp" || value === "both";
  const em = value === "email" || value === "both";
  const set = (nextWa: boolean, nextEm: boolean) => {
    if (!nextWa && !nextEm) return;
    onChange(nextWa && nextEm ? "both" : nextWa ? "whatsapp" : "email");
  };
  const chip = (on: boolean, label: string, icon: React.ReactNode, toggle: () => void, title: string) => (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      aria-pressed={on}
      title={title}
      className={cn(
        "press inline-flex items-center gap-1 rounded-md border font-medium transition-colors",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        on ? "border-brand-300 bg-brand-50 text-brand-800" : "border-ink-200 bg-card text-ink-500 hover:text-ink-700",
        disabled && "opacity-60",
      )}
    >
      {icon}
      {label}
    </button>
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-1" role="group" aria-label={t("remChannel.channels")}>
      {chip(wa, t("remChannel.whatsapp"), <FaWhatsapp aria-hidden />, () => set(!wa, em), wa ? t("remChannel.sentWhatsapp") : t("remChannel.addWhatsapp"))}
      {chip(em, t("remChannel.email"), <FaEnvelope aria-hidden />, () => set(wa, !em), em ? t("remChannel.sentEmail") : t("remChannel.addEmail"))}
    </span>
  );
}
