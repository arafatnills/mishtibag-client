"use client";

import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang } = useTranslation();

  return (
    <div
      role="group"
      aria-label="Language toggle"
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-muted/60 p-0.5 text-xs font-semibold",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setLang("bn")}
        aria-pressed={lang === "bn"}
        className={cn(
          "min-h-8 rounded-full px-2.5 py-1 transition-colors",
          lang === "bn"
            ? "bg-primary text-white shadow-xs"
            : "text-foreground/75 hover:text-foreground",
        )}
      >
        বাংলা
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={cn(
          "min-h-8 rounded-full px-2.5 py-1 transition-colors",
          lang === "en"
            ? "bg-primary text-white shadow-xs"
            : "text-foreground/75 hover:text-foreground",
        )}
      >
        English
      </button>
    </div>
  );
}
