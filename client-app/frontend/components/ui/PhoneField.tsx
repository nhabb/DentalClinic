"use client";

import { useEffect, useRef, useState } from "react";
import {
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import examples from "libphonenumber-js/mobile/examples";
import { cn } from "@/lib/utils";
import { inputClass } from "@/components/ui/FormField";
import { useTranslation } from "@/lib/i18n";
import { CountryFlag, CountryPicker } from "@/components/ui/CountryPicker";

/** The country a number without its dialling code is taken to be in. */
export const DEFAULT_PHONE_COUNTRY: CountryCode = "LB";

/** Several countries share a dialling code (+1, +7, +44…): the one a bare code stands for. */
const MAIN_COUNTRY_OF: Record<string, CountryCode> = { "1": "US", "7": "RU", "44": "GB", "61": "AU", "212": "MA", "47": "NO", "590": "GP", "262": "RE" };

/** The country a dialling code ("961") stands for. */
export function countryOfDial(dial: string): CountryCode | null {
  return MAIN_COUNTRY_OF[dial] ?? getCountries().find((c) => getCountryCallingCode(c) === dial) ?? null;
}

/**
 * A stored number split for the field: its country and the number within it.
 * "+96170123456" is Lebanon and "70 123 456"; a number kept from before,
 * with no dialling code ("03 123 456"), is taken to be in `fallback`, as it
 * is shown unchanged.
 */
export function splitPhone(value: string | null | undefined, fallback: CountryCode): { country: CountryCode; national: string } {
  const raw = (value ?? "").trim();
  if (!raw) return { country: fallback, national: "" };
  const international = raw.startsWith("00") ? `+${raw.slice(2)}` : raw;
  if (international.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(international);
    if (parsed) {
      const country = parsed.country ?? countryOfDial(parsed.countryCallingCode) ?? fallback;
      return { country, national: parsed.country ? parsed.formatNational() : parsed.nationalNumber };
    }
    const dial = international.slice(1).replace(/\D/g, "");
    for (let n = Math.min(3, dial.length); n >= 1; n--) {
      const country = countryOfDial(dial.slice(0, n));
      if (country) return { country, national: dial.slice(n) };
    }
  }
  return { country: fallback, national: raw };
}

/** The number to keep: international, "+96170123456"; empty when no digit was typed. */
export function joinPhone(country: CountryCode, national: string): string {
  const digits = national.replace(/\D/g, "");
  if (!digits) return "";
  return parsePhoneNumberFromString(digits, country)?.number ?? `+${getCountryCallingCode(country)}${digits.replace(/^0+/, "")}`;
}

/** A stored number as people read it ("+961 70 123 456"), its country, and a tel: link. */
export function formatPhone(raw: string): { text: string; country?: CountryCode; href: string } {
  const parsed = parsePhoneNumberFromString(raw, DEFAULT_PHONE_COUNTRY);
  return parsed
    ? { text: parsed.formatInternational(), country: parsed.country, href: parsed.getURI() }
    : { text: raw, href: `tel:${raw.replace(/[^\d+]/g, "")}` };
}

/** A stored number shown with its country's flag. */
export function PhoneText({ value, className }: { value: string; className?: string }) {
  const phone = formatPhone(value);
  return (
    <span dir="ltr" className={cn("inline-flex items-center gap-1.5 tabular-nums", className)}>
      {phone.country && <CountryFlag code={phone.country} />}
      {phone.text}
    </span>
  );
}

/** What a number of that country looks like, for the placeholder. */
function exampleOf(country: CountryCode): string {
  try {
    return getExampleNumber(country, examples)?.formatNational() ?? "";
  } catch {
    return "";
  }
}

/**
 * A phone number with its country: the flag and the dialling code, chosen
 * from a searchable list of countries with their names, beside the number.
 * It keeps the number in international form ("+96170123456"); a number
 * typed with its leading 0 ("03 123 456") loses it there, as it should.
 */
export function PhoneField({
  value,
  onChange,
  defaultCountry = DEFAULT_PHONE_COUNTRY,
  id,
  required,
  disabled,
  placeholder,
  size = "md",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  defaultCountry?: CountryCode;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  /** "sm" for the compact rows of a list editor. */
  size?: "md" | "sm";
  className?: string;
}) {
  const { t, language } = useTranslation();
  const [parts, setParts] = useState(() => splitPhone(value, defaultCountry));
  // The value this field last gave its form: only a change from outside is read back in.
  const gave = useRef(value);
  useEffect(() => {
    if (value === gave.current) return;
    gave.current = value;
    setParts(splitPhone(value, defaultCountry));
  }, [value, defaultCountry]);

  const give = (country: CountryCode, national: string) => {
    setParts({ country, national });
    const next = joinPhone(country, national);
    gave.current = next;
    onChange(next);
  };

  return (
    <div dir="ltr" className={cn("flex gap-2", className)}>
      <CountryPicker
        value={parts.country}
        onChange={(country) => give(country, parts.national)}
        locale={language}
        show="dial"
        size={size}
        disabled={disabled}
        label={t("phone.country")}
        searchPlaceholder={t("phone.searchCountry")}
        emptyText={t("phone.noCountry")}
        className="shrink-0"
      />
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={parts.national}
        onChange={(e) => give(parts.country, e.target.value.replace(/[^\d\s()-]/g, ""))}
        required={required}
        disabled={disabled}
        placeholder={placeholder ?? exampleOf(parts.country)}
        className={cn(inputClass, "min-w-0 flex-1", size === "sm" && "h-9 px-2.5")}
      />
    </div>
  );
}
