"use client";

import type * as React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { formatBDT, toBanglaDigits } from "@/lib/format";
import type { OrderStatus, PaymentStatus, UnitType } from "@/types";
import { bn, type TranslationKey } from "./bn";
import { en } from "./en";

export type Language = "bn" | "en";

const STORAGE_KEY = "mishtibag_lang";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  pick: (bnText?: string | null, enText?: string | null) => string;
  formatNumber: (value: number | string) => string;
  formatPrice: (amount: number) => string;
  formatDate: (value: string | Date, withTime?: boolean) => string;
  orderStatusLabel: (status: OrderStatus) => string;
  paymentStatusLabel: (status: PaymentStatus) => string;
  unitLabel: (unitType: UnitType, unitValue?: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Always start in "bn" on SSR and initial client render to avoid hydration mismatch
  const [lang, setLangState] = useState<Language>("bn");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "bn") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "bn" ? "en" : "bn");
  }, [lang, setLang]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const dict = lang === "en" ? en : bn;
      let text: string = dict[key] || bn[key] || key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replaceAll(`{${k}}`, String(v));
        }
      }
      return text;
    },
    [lang],
  );

  const pick = useCallback(
    (bnText?: string | null, enText?: string | null) => {
      if (lang === "en" && enText && enText.trim().length > 0) {
        return enText;
      }
      return bnText || enText || "";
    },
    [lang],
  );

  const formatNumber = useCallback(
    (value: number | string) => {
      if (lang === "bn") {
        return toBanglaDigits(value);
      }
      if (typeof value === "number") {
        return new Intl.NumberFormat("en-BD").format(value);
      }
      return String(value);
    },
    [lang],
  );

  const formatPrice = useCallback(
    (amount: number) => {
      return formatBDT(amount, lang === "bn");
    },
    [lang],
  );

  const formatDate = useCallback(
    (value: string | Date, withTime = false) => {
      const d = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(d.getTime())) return "";
      const locale = lang === "bn" ? "bn-BD" : "en-BD";
      const opts: Intl.DateTimeFormatOptions = withTime
        ? {
            timeZone: "Asia/Dhaka",
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }
        : {
            timeZone: "Asia/Dhaka",
            year: "numeric",
            month: "short",
            day: "numeric",
          };
      return new Intl.DateTimeFormat(locale, opts).format(d);
    },
    [lang],
  );

  const orderStatusLabel = useCallback(
    (status: OrderStatus) => {
      const key = `status.order.${status}` as TranslationKey;
      return t(key);
    },
    [t],
  );

  const paymentStatusLabel = useCallback(
    (status: PaymentStatus) => {
      const key = `status.payment.${status}` as TranslationKey;
      return t(key);
    },
    [t],
  );

  const unitLabel = useCallback(
    (unitType: UnitType, unitValue = 1) => {
      const key = `unit.${unitType}` as TranslationKey;
      const label = t(key);
      if (unitValue === 1) return label;
      return `${formatNumber(unitValue)} ${label}`;
    },
    [t, formatNumber],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
      pick,
      formatNumber,
      formatPrice,
      formatDate,
      orderStatusLabel,
      paymentStatusLabel,
      unitLabel,
    }),
    [
      lang,
      setLang,
      toggleLang,
      t,
      pick,
      formatNumber,
      formatPrice,
      formatDate,
      orderStatusLabel,
      paymentStatusLabel,
      unitLabel,
    ],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useTranslation must be used within a LanguageProvider");
  }
  return ctx;
}
