"use client";

import { CheckIcon, ChevronDownIcon, Search, XIcon } from "lucide-react";
import type * as React from "react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface SearchableSelectOption {
  value: string;
  label: string;
  searchText?: string;
  keywords?: string[];
  disabled?: boolean;
}

export interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  title?: string;
  disabled?: boolean;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  id?: string;
  className?: string;
}

const MOBILE_MAX_WIDTH = 639;

function useIsSmallViewport() {
  const [isSmall, setIsSmall] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`);
    const update = () => setIsSmall(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  return isSmall;
}

function useVisualViewportHeight(active: boolean) {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!active || typeof window === "undefined") {
      setHeight(null);
      return;
    }

    const sync = () => {
      const vv = window.visualViewport;
      const next = vv ? Math.round(vv.height) : window.innerHeight;
      setHeight(next > 0 ? next : window.innerHeight);
    };

    sync();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);

    return () => {
      vv?.removeEventListener("resize", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, [active]);

  return height;
}

interface PopoverGeometry {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function SearchableSelect({
  options,
  value = "",
  onValueChange,
  placeholder,
  searchPlaceholder,
  emptyText,
  title,
  disabled = false,
  ariaLabel,
  ariaInvalid = false,
  id,
  className,
}: SearchableSelectProps) {
  const { lang } = useTranslation();
  const generatedId = useId();
  const listboxId = `searchable-select-list-${generatedId}`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [popoverCoords, setPopoverCoords] = useState<PopoverGeometry | null>(
    null,
  );
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);

  const isSmallScreen = useIsSmallViewport();
  const vvHeight = useVisualViewportHeight(open);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const resolvedSearchPlaceholder =
    searchPlaceholder || (lang === "en" ? "Search..." : "খুঁজুন...");
  const resolvedEmptyText =
    emptyText ||
    (lang === "en" ? "No matching option found" : "কোনো তথ্য পাওয়া যায়নি");
  const resolvedTitle = title || placeholder;
  const closeAriaLabel = lang === "en" ? "Close selection" : "বন্ধ করুন";

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      if (opt.label.toLowerCase().includes(q)) return true;
      if (opt.searchText?.toLowerCase().includes(q)) {
        return true;
      }
      if (opt.keywords?.some((k) => k.toLowerCase().includes(q))) {
        return true;
      }
      return false;
    });
  }, [options, query]);

  const closeAndReturnFocus = useCallback(
    (restoreFocus = true) => {
      if (restoreFocus && !isSmallScreen) {
        triggerRef.current?.focus({ preventScroll: true });
      }
      setOpen(false);
      setQuery("");
      setHighlightedIdx(-1);
      if (restoreFocus) {
        window.requestAnimationFrame(() => {
          triggerRef.current?.focus({ preventScroll: true });
        });
      }
    },
    [isSmallScreen],
  );

  const handleSelectOption = useCallback(
    (nextValue: string) => {
      onValueChange?.(nextValue);
      closeAndReturnFocus(true);
    },
    [onValueChange, closeAndReturnFocus],
  );

  const updatePopoverPosition = useCallback(() => {
    if (typeof window === "undefined" || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vv = window.visualViewport;
    const vpW = vv ? vv.width : window.innerWidth;
    const vpH = vv ? vv.height : window.innerHeight;
    const offsetTop = vv ? vv.offsetTop : 0;

    const margin = 8;
    const gap = 4;
    const searchHeaderReserve = 56;
    const desiredMaxList = 320;
    const width = Math.min(Math.max(rect.width, 220), vpW - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, vpW - width - margin));

    const spaceBelow = offsetTop + vpH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - offsetTop - margin - gap;
    const openBelow = spaceBelow >= 170 || spaceBelow >= spaceAbove;
    const available = Math.max(
      140,
      Math.min(
        desiredMaxList + searchHeaderReserve,
        openBelow ? spaceBelow : spaceAbove,
      ),
    );

    const top = openBelow
      ? Math.min(rect.bottom + gap, offsetTop + vpH - available - margin)
      : Math.max(offsetTop + margin, rect.top - gap - available);

    setPopoverCoords({
      top: Math.max(offsetTop + margin, top),
      left,
      width,
      maxHeight: available,
    });
  }, []);

  // Resolve portal host & initial desktop geometry when opening
  useEffect(() => {
    if (!open || isSmallScreen || typeof document === "undefined") {
      setPopoverCoords(null);
      return;
    }

    const dialogHost = triggerRef.current?.closest(
      '[data-slot="dialog-content"], [data-slot="sheet-content"]',
    ) as HTMLElement | null;
    setPortalHost(dialogHost ?? document.body);
    updatePopoverPosition();

    // Reposition smoothly on resize, visualViewport changes, or scroll — NEVER close
    const onScroll = () => updatePopoverPosition();
    window.addEventListener("resize", updatePopoverPosition);
    window.addEventListener("orientationchange", updatePopoverPosition);
    window.addEventListener("scroll", onScroll, true);
    window.visualViewport?.addEventListener("resize", updatePopoverPosition);

    const rafId = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updatePopoverPosition);
      window.removeEventListener("orientationchange", updatePopoverPosition);
      window.removeEventListener("scroll", onScroll, true);
      window.visualViewport?.removeEventListener(
        "resize",
        updatePopoverPosition,
      );
    };
  }, [open, isSmallScreen, updatePopoverPosition]);

  // Desktop outside-pointer & Escape handlers (ignores target inside content/trigger and never closes on blur/resize)
  useEffect(() => {
    if (!open || isSmallScreen || typeof document === "undefined") return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      closeAndReturnFocus(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeAndReturnFocus(true);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, isSmallScreen, closeAndReturnFocus]);

  // Scroll selected option into view once opened
  useEffect(() => {
    if (!open) return;
    const rafId = window.requestAnimationFrame(() => {
      const selectedEl = listRef.current?.querySelector(
        '[data-selected="true"]',
      ) as HTMLElement | null;
      selectedEl?.scrollIntoView({ block: "nearest" });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open]);

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredOptions.length === 0
          ? -1
          : prev <= 0
            ? filteredOptions.length - 1
            : prev - 1,
      );
    } else if (e.key === "Home") {
      if (
        filteredOptions.length > 0 &&
        document.activeElement !== searchInputRef.current
      ) {
        e.preventDefault();
        setHighlightedIdx(0);
      }
    } else if (e.key === "End") {
      if (
        filteredOptions.length > 0 &&
        document.activeElement !== searchInputRef.current
      ) {
        e.preventDefault();
        setHighlightedIdx(filteredOptions.length - 1);
      }
    } else if (e.key === "Enter") {
      const idx =
        highlightedIdx >= 0 && highlightedIdx < filteredOptions.length
          ? highlightedIdx
          : filteredOptions.length === 1
            ? 0
            : -1;
      if (idx >= 0 && !filteredOptions[idx].disabled) {
        e.preventDefault();
        handleSelectOption(filteredOptions[idx].value);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeAndReturnFocus(true);
    }
  };

  const renderSearchBar = (autoFocusDesktop = false) => (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        ref={searchInputRef}
        type="search"
        inputMode="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        // biome-ignore lint/a11y/noAutofocus: Intentional desktop focus when popover opens
        autoFocus={autoFocusDesktop}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setHighlightedIdx(0);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          handleListKeyDown(e);
        }}
        placeholder={resolvedSearchPlaceholder}
        aria-label={resolvedSearchPlaceholder}
        data-slot="searchable-select-search"
        className="h-11 w-full rounded-xl border border-input bg-white pr-3.5 pl-9 text-base leading-normal text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 sm:h-10 sm:rounded-lg"
      />
    </div>
  );

  const renderOptionsList = () => (
    <div
      ref={listRef}
      id={listboxId}
      role="listbox"
      aria-label={ariaLabel || resolvedTitle}
      data-slot="searchable-select-list"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5"
    >
      {filteredOptions.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm leading-relaxed text-muted-foreground">
          {resolvedEmptyText}
        </p>
      ) : (
        filteredOptions.map((opt, idx) => {
          const isSelected = opt.value === value;
          const isHighlighted = idx === highlightedIdx;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              data-selected={isSelected ? "true" : undefined}
              disabled={opt.disabled}
              onClick={() => !opt.disabled && handleSelectOption(opt.value)}
              className={cn(
                "relative flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-base leading-relaxed outline-none transition-colors sm:min-h-9 sm:py-1.5 sm:text-sm",
                isSelected
                  ? "bg-brand-mint font-semibold text-primary"
                  : isHighlighted
                    ? "bg-accent text-primary"
                    : "text-foreground hover:bg-accent/70 focus-visible:bg-accent",
                opt.disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <span className="truncate">{opt.label}</span>
              {isSelected && (
                <CheckIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary"
                />
              )}
            </button>
          );
        })
      )}
    </div>
  );

  const mobileSheetStyle: React.CSSProperties | undefined =
    isSmallScreen && open && vvHeight
      ? {
          maxHeight: `${Math.max(200, vvHeight - 12)}px`,
          height: `${Math.min(Math.round(vvHeight * 0.88), 544)}px`,
        }
      : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-haspopup="listbox"
        aria-label={ariaLabel || resolvedTitle}
        aria-invalid={ariaInvalid}
        disabled={disabled}
        data-slot="select-trigger"
        data-placeholder={!selectedOption ? "" : undefined}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => !prev);
        }}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-input bg-white py-2 pr-3 pl-3.5 text-left text-base leading-relaxed whitespace-nowrap transition-colors outline-none select-none hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 sm:text-sm",
          !selectedOption ? "text-muted-foreground" : "text-foreground",
          className,
        )}
      >
        <span className="min-w-0 truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className="pointer-events-none size-4 shrink-0 text-muted-foreground"
        />
      </button>

      {/* Mobile (< 640px): Fixed-header bottom sheet impervious to soft-keyboard resize */}
      {isSmallScreen && (
        <Sheet
          open={open}
          onOpenChange={(next) => {
            if (!next) {
              closeAndReturnFocus(true);
            } else {
              setOpen(true);
            }
          }}
        >
          <SheetContent
            side="bottom"
            showCloseButton={false}
            style={mobileSheetStyle}
            onOpenAutoFocus={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              window.requestAnimationFrame(() => {
                triggerRef.current?.focus({ preventScroll: true });
              });
            }}
            data-slot="searchable-select-sheet"
            className="flex h-[min(82vh,34rem)] max-h-[calc(100vh-0.75rem)] flex-col gap-0 overflow-hidden rounded-t-2xl border-t border-border bg-white p-0 pb-[env(safe-area-inset-bottom)] supports-[height:100dvh]:h-[min(82dvh,34rem)] supports-[height:100dvh]:max-h-[calc(100dvh-0.75rem)]"
          >
            <div className="shrink-0 border-b border-border bg-white px-4 pt-3.5 pb-3">
              <div className="flex items-center justify-between gap-2">
                <SheetTitle className="truncate text-base leading-[1.35] font-bold text-foreground">
                  {resolvedTitle}
                </SheetTitle>
                <SheetClose asChild>
                  <button
                    type="button"
                    aria-label={closeAriaLabel}
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <XIcon className="size-4" />
                  </button>
                </SheetClose>
              </div>
              <SheetDescription className="sr-only">
                {resolvedTitle}
              </SheetDescription>
              <div className="mt-2.5">{renderSearchBar(false)}</div>
            </div>
            {renderOptionsList()}
          </SheetContent>
        </Sheet>
      )}

      {/* Desktop / tablet / landscape (>= 640px): Portal popover immune to resize & scroll */}
      {!isSmallScreen &&
        open &&
        portalHost &&
        popoverCoords &&
        createPortal(
          <div
            ref={popoverRef}
            data-slot="searchable-select-popover"
            style={{
              position: "fixed",
              top: popoverCoords.top,
              left: popoverCoords.left,
              width: popoverCoords.width,
              maxHeight: popoverCoords.maxHeight,
            }}
            className="z-(--z-popover) flex flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-float duration-150 animate-in fade-in-0"
          >
            <div className="shrink-0 border-b border-border bg-white p-2">
              {renderSearchBar(true)}
            </div>
            {renderOptionsList()}
          </div>,
          portalHost,
        )}
    </>
  );
}
