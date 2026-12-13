"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { FaCopy, FaDesktop, FaEnvelope, FaGoogle } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { emailHref, gmailHref, outlookHref } from "@/components/marketing/site";

/** Room the menu needs below its button before it opens upwards instead. */
const MENU_HEIGHT = 220;

/**
 * An email address to write to, as a button that asks how: Gmail first, then
 * Outlook on the web, the computer's own mail app, or copying the address.
 * A plain mailto: link opens whatever the computer calls its mail app, which
 * on most Windows machines is Outlook even for people who live in Gmail.
 */
export function EmailMenu({
  to,
  subject = "",
  className,
  children,
}: {
  to: string;
  subject?: string;
  /** The button's own look; the menu brings its own. */
  className?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [upwards, setUpwards] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const toggle = () => {
    const rect = box.current?.getBoundingClientRect();
    setUpwards(!!rect && window.innerHeight - rect.bottom < MENU_HEIGHT && rect.top > MENU_HEIGHT);
    setCopied(false);
    setOpen((v) => !v);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(to);
      setCopied(true);
      window.setTimeout(() => setOpen(false), 900);
    } catch {
      /* the address is on the button: it can be selected by hand */
    }
  };

  const item = "flex w-full items-center gap-3 px-3.5 py-2.5 text-start text-sm text-ink-800 hover:bg-ink-50";

  return (
    <span ref={box} className="relative inline-flex">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={className}>
        {children}
      </button>
      {open && (
        <span
          role="menu"
          className={cn(
            "absolute start-0 z-50 min-w-60 overflow-hidden rounded-lg border border-ink-200 bg-white py-1 shadow-lg",
            upwards ? "bottom-full mb-2" : "top-full mt-2",
          )}
        >
          <a role="menuitem" href={gmailHref(subject, to)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className={item}>
            <FaGoogle aria-hidden className="size-3.5 shrink-0 text-ink-500" /> {t("emailMenu.gmail")}
          </a>
          <a role="menuitem" href={outlookHref(subject, to)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className={item}>
            <FaEnvelope aria-hidden className="size-3.5 shrink-0 text-ink-500" /> {t("emailMenu.outlook")}
          </a>
          <a role="menuitem" href={emailHref(subject, to)} onClick={() => setOpen(false)} className={item}>
            <FaDesktop aria-hidden className="size-3.5 shrink-0 text-ink-500" /> {t("emailMenu.app")}
          </a>
          <button type="button" role="menuitem" onClick={() => void copy()} className={cn(item, "border-t border-ink-100")}>
            <FaCopy aria-hidden className="size-3.5 shrink-0 text-ink-500" />
            <span className="min-w-0">
              <span className="block">{copied ? t("emailMenu.copied") : t("emailMenu.copy")}</span>
              <span className="block truncate text-xs text-ink-500" dir="ltr">
                {to}
              </span>
            </span>
          </button>
        </span>
      )}
    </span>
  );
}
