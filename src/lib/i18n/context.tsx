"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { DICTIONARIES, LOCALE_META, LOCALIZED_DESTINATIONS, type Dictionary, type Locale } from "./dictionaries";

const STORAGE_KEY = "hp.locale.v1";

interface I18nValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Dictionary;
  destinationName: (slug: string, fallback: string) => string;
  destinationSummary: (slug: string, fallback: string) => string;
}

const I18nContext = createContext<I18nValue>({
  locale: "en",
  setLocale: () => {},
  t: DICTIONARIES.en,
  destinationName: (_slug, fallback) => fallback,
  destinationSummary: (_slug, fallback) => fallback,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && saved in DICTIONARIES) {
        setLocaleState(saved);
        document.documentElement.lang = LOCALE_META[saved].htmlLang;
      }
    } catch {
      // Ignore storage access issues.
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = LOCALE_META[next].htmlLang;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access issues.
    }
  }, []);

  const destinationName = useCallback(
    (slug: string, fallback: string) => LOCALIZED_DESTINATIONS[locale]?.[slug]?.name ?? fallback,
    [locale],
  );
  const destinationSummary = useCallback(
    (slug: string, fallback: string) => LOCALIZED_DESTINATIONS[locale]?.[slug]?.summary ?? fallback,
    [locale],
  );

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        t: DICTIONARIES[locale],
        destinationName,
        destinationSummary,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
