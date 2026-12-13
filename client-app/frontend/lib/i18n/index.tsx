"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { safeStorage } from "@/lib/browser-compat";
import { localePath } from "./locale-routes";
import en from "./translations/en.json";
import fr from "./translations/fr.json";
import ar from "./translations/ar.json";

export type Language = "en" | "fr" | "ar";

type Translations = typeof en;

const TRANSLATIONS: Record<Language, Translations> = { en, fr, ar };

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  isRTL: boolean;
}

const I18nContext = createContext<I18nContextType>({
  language: "en",
  setLanguage: () => {},
  t: (key) => key,
  isRTL: false,
});

/** The text for a dotted key in one language, or the key itself when it has none. */
export function translate(language: Language, key: string): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let value: any = TRANSLATIONS[language];
  for (const k of key.split(".")) {
    if (value && typeof value === "object") value = value[k];
    else return key;
  }
  return typeof value === "string" ? value : key;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    // Read saved language synchronously on first client render to avoid flash
    if (typeof window === "undefined") return "en";
    const saved = safeStorage.getItem("language") as Language;
    return saved && ["en", "fr", "ar"].includes(saved) ? saved : "en";
  });

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    safeStorage.setItem("language", lang);
  }, []);

  const t = useCallback((key: string) => translate(language, key), [language]);

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, isRTL: language === "ar" }}>
      {children}
    </I18nContext.Provider>
  );
}

/**
 * A public page whose address says its language (/ar/..., /fr/..., English
 * without a prefix). Inside it the language is that one from the first render,
 * on the server too, so search engines read the page in its own language;
 * choosing another language goes to that language's address of the same page
 * (`path`, without prefix). Visiting it also becomes the saved choice, so the
 * sign-in and the app that follow speak the same language.
 */
export function LanguageScope({ language, path, children }: { language: Language; path: string; children: React.ReactNode }) {
  const root = useContext(I18nContext);
  const router = useRouter();

  useEffect(() => {
    if (root.language !== language) root.setLanguage(language);
    // Only the address decides; the saved choice follows it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const setLanguage = useCallback(
    (next: Language) => {
      root.setLanguage(next);
      router.push(localePath(next, path));
    },
    [root, router, path],
  );
  const t = useCallback((key: string) => translate(language, key), [language]);

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, isRTL: language === "ar" }}>
      <div lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
        {children}
      </div>
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  return useContext(I18nContext);
}
