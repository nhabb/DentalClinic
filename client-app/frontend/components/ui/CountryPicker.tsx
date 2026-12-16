"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type SVGProps } from "react";
import { createPortal } from "react-dom";
import * as Flags from "country-flag-icons/react/3x2";
import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

/** A country as the pickers show it: its code, its name in the page's language, its dialling code. */
export interface CountryOption {
  code: CountryCode;
  name: string;
  dial: string;
}

const byLocale = new Map<string, CountryOption[]>();

/** Every country with a dialling code, named in `locale` (the browser's own names), sorted by name. */
export function countryOptions(locale: string): CountryOption[] {
  const hit = byLocale.get(locale);
  if (hit) return hit;
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale, "en"], { type: "region" });
  } catch {
    names = null;
  }
  const list = getCountries()
    .map((code) => ({ code, name: names?.of(code) ?? code, dial: getCountryCallingCode(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  byLocale.set(locale, list);
  return list;
}

const FLAGS = Flags as unknown as Record<string, ComponentType<SVGProps<SVGSVGElement>>>;

/** A country's flag as an image: Windows draws no flag emoji, only two letters. */
export function CountryFlag({ code, className }: { code: string; className?: string }) {
  const Flag = FLAGS[code];
  const look = cn("h-3.5 w-5 shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0/0.08)]", className);
  return Flag ? <Flag aria-hidden className={look} /> : <span aria-hidden className={cn(look, "inline-block bg-ink-100")} />;
}

/**
 * A country, chosen from a searchable list with flags, names and dialling
 * codes. The button shows the flag and either the dialling code (beside a
 * phone number) or the name. The list opens above the page (a portal), so a
 * dialog's edges never cut it, and above or below the button, where there is
 * room. Escape closes it without closing the dialog around it.
 */
export function CountryPicker({
  value,
  onChange,
  locale: localeProp,
  show = "name",
  size = "md",
  placeholder: placeholderProp,
  label: labelProp,
  searchPlaceholder: searchPlaceholderProp,
  emptyText: emptyTextProp,
  disabled,
  className,
}: {
  value: CountryCode | null;
  onChange: (code: CountryCode) => void;
  /** The language of the country names; the page's own by default. */
  locale?: string;
  /** What the button shows beside the flag: the name, the dialling code (beside a phone number), or both. */
  show?: "name" | "dial" | "both";
  /** "sm" for the compact rows of a list editor. */
  size?: "md" | "sm";
  placeholder?: string;
  label?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
}) {
  const { t, language } = useTranslation();
  const locale = localeProp ?? language;
  const placeholder = placeholderProp ?? t("phone.chooseCountry");
  const label = labelProp ?? t("phone.country");
  const searchPlaceholder = searchPlaceholderProp ?? t("phone.searchCountry");
  const emptyText = emptyTextProp ?? t("phone.noCountry");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const options = useMemo(() => countryOptions(locale), [locale]);
  const selected = value ? options.find((o) => o.code === value) : undefined;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return options;
    return options.filter((o) => o.name.toLowerCase().includes(q) || o.code.toLowerCase() === q || o.dial.startsWith(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const pick = (code: CountryCode) => {
    onChange(code);
    close();
    buttonRef.current?.focus();
  };

  // Placed under the button, or over it when the window has no room below.
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const box = buttonRef.current?.getBoundingClientRect();
      if (!box) return;
      const width = Math.min(Math.max(box.width, 300), window.innerWidth - 16);
      const left = Math.min(Math.max(8, box.left), window.innerWidth - width - 8);
      const below = window.innerHeight - box.bottom;
      setPlace(
        below < 300 && box.top > below
          ? { left, width, bottom: window.innerHeight - box.top + 4 }
          : { left, width, top: box.bottom + 4 },
      );
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open]);

  // A press anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close();
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  // The chosen country in view when the list opens.
  useEffect(() => {
    if (!open || !value) return;
    panelRef.current?.querySelector(`[data-code="${value}"]`)?.scrollIntoView({ block: "center" });
  }, [open, value]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={selected ? `${label}: ${selected.name} +${selected.dial}` : label}
        onClick={() => (open ? close() : setOpen(true))}
        className={cn(
          "inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-card text-sm text-ink-900",
          size === "sm" ? "h-9 px-2.5" : "h-11 px-3",
          "transition-[border-color,box-shadow] duration-150 hover:border-ink-300",
          "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15",
          "disabled:cursor-not-allowed disabled:opacity-55",
          show !== "dial" && "w-full",
          className,
        )}
      >
        {selected && <CountryFlag code={selected.code} />}
        <span
          dir={show === "dial" ? "ltr" : undefined}
          className={cn(show === "dial" ? "tabular-nums" : "min-w-0 flex-1 truncate text-start", !selected && "text-ink-400")}
        >
          {!selected ? placeholder : show === "dial" ? `+${selected.dial}` : selected.name}
        </span>
        {selected && show === "both" && (
          <span dir="ltr" className="tabular-nums text-ink-500">
            +{selected.dial}
          </span>
        )}
        <ChevronDown aria-hidden className="h-3.5 w-3.5 shrink-0 text-ink-400" />
      </button>
      {open &&
        place &&
        createPortal(
          <div
            ref={panelRef}
            style={{ position: "fixed", left: place.left, width: place.width, top: place.top, bottom: place.bottom }}
            className="z-[1000] overflow-hidden rounded-lg border border-ink-200 bg-card shadow-lg"
            onKeyDown={(e) => {
              if (e.key !== "Escape") return;
              // Only the list closes: the dialog around it listens for Escape too.
              e.stopPropagation();
              close();
              buttonRef.current?.focus();
            }}
          >
            <div className="flex items-center gap-2 border-b border-ink-100 px-3">
              <Search aria-hidden className="h-4 w-4 shrink-0 text-ink-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && shown[0]) {
                    e.preventDefault();
                    pick(shown[0].code);
                  }
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-10 w-full bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400"
              />
            </div>
            <ul role="listbox" aria-label={label} className="max-h-64 overflow-y-auto py-1">
              {shown.length === 0 && <li className="px-3 py-2 text-sm text-ink-500">{emptyText}</li>}
              {shown.map((o) => (
                <li key={o.code} role="option" aria-selected={o.code === value} data-code={o.code}>
                  <button
                    type="button"
                    onClick={() => pick(o.code)}
                    className={cn(
                      "flex w-full items-center gap-3 px-3 py-2 text-start text-sm text-ink-800 hover:bg-ink-50",
                      o.code === value && "bg-brand-50/70 font-medium text-ink-900",
                    )}
                  >
                    <CountryFlag code={o.code} />
                    <span className="min-w-0 flex-1 truncate">{o.name}</span>
                    <span dir="ltr" className="tabular-nums text-xs text-ink-500">
                      +{o.dial}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </>
  );
}
