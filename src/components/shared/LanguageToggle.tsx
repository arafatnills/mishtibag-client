"use client";

import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageToggle({
  className,
  compactMobile = false,
}: {
  className?: string;
  compactMobile?: boolean;
}) {
  const { lang, setLang } = useTranslation();

  return (
    <fieldset
      aria-label="Language toggle"
      className={cn(
        "m-0 inline-flex min-w-0 shrink-0 items-center rounded-full border border-border bg-brand-green-tint p-0.5 text-xs font-semibold",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setLang("bn")}
        aria-pressed={lang === "bn"}
        className={cn(
          "inline-flex min-h-8 items-center justify-center rounded-full px-2.5 py-1 leading-normal transition-colors",
          compactMobile && "px-2 sm:px-2.5",
          lang === "bn"
            ? "bg-primary text-white"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {compactMobile ? (
          <>
            <span className="sm:hidden">বাং</span>
            <span className="hidden sm:inline">বাংলা</span>
          </>
        ) : (
          "বাংলা"
        )}
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={cn(
          "inline-flex min-h-8 items-center justify-center rounded-full px-2.5 py-1 leading-normal transition-colors",
          compactMobile && "px-2 sm:px-2.5",
          lang === "en"
            ? "bg-primary text-white"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {compactMobile ? (
          <>
            <span className="sm:hidden">EN</span>
            <span className="hidden sm:inline">English</span>
          </>
        ) : (
          "English"
        )}
      </button>
    </fieldset>
  );
}
