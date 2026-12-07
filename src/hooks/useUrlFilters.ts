"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delayMs = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function useUrlFilters() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const getParam = useCallback(
    (key: string, fallback = ""): string => {
      const val = searchParams.get(key);
      return val !== null && val !== "" ? val : fallback;
    },
    [searchParams],
  );

  const getEnumParam = useCallback(
    <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
      const val = searchParams.get(key);
      if (val && (allowed as readonly string[]).includes(val)) {
        return val as T;
      }
      return fallback;
    },
    [searchParams],
  );

  const getNumParam = useCallback(
    (key: string, fallback: number, min = 1, max = 1000): number => {
      const raw = searchParams.get(key);
      if (!raw) return fallback;
      const num = Number(raw);
      if (!Number.isFinite(num) || num < min || num > max) return fallback;
      return Math.floor(num);
    },
    [searchParams],
  );

  const setParams = useCallback(
    (
      updates: Record<string, string | number | null | undefined>,
      options: {
        resetPage?: boolean;
        defaults?: Record<string, string | number>;
      } = {},
    ) => {
      const next = new URLSearchParams(searchParams.toString());
      const { resetPage = true, defaults = {} } = options;

      if (resetPage && !("page" in updates)) {
        next.delete("page");
      }

      for (const [k, v] of Object.entries(updates)) {
        const strVal = v === null || v === undefined ? "" : String(v).trim();
        const defVal = defaults[k] !== undefined ? String(defaults[k]) : "";
        if (!strVal || strVal === defVal || (k === "page" && strVal === "1")) {
          next.delete(k);
        } else {
          next.set(k, strVal);
        }
      }

      const qs = next.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      router.replace(target, { scroll: false });
    },
    [searchParams, pathname, router],
  );

  const clearParams = useCallback(
    (keys?: string[]) => {
      if (!keys) {
        router.replace(pathname, { scroll: false });
        return;
      }
      const next = new URLSearchParams(searchParams.toString());
      for (const k of keys) next.delete(k);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, pathname, router],
  );

  return {
    searchParams,
    getParam,
    getEnumParam,
    getNumParam,
    setParams,
    clearParams,
  };
}
