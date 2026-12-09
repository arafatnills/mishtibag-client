"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, XIcon } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import * as React from "react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTranslation } from "@/lib/i18n";

const MOBILE_MAX_WIDTH = 639;

interface MobileSelectContextValue {
  isMobile: boolean;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const MobileSelectContext =
  React.createContext<MobileSelectContextValue | null>(null);
const MobileSheetRenderContext = React.createContext(false);

function useIsSmallScreen() {
  const [isSmall, setIsSmall] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`);
    const update = () => setIsSmall(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  return isSmall;
}

function Select({
  value,
  defaultValue,
  onValueChange,
  open,
  onOpenChange,
  disabled,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const isMobile = useIsSmallScreen();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);

  const handleMobileOpen = React.useCallback(
    (next: boolean) => {
      setMobileOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  const ctxValue = React.useMemo<MobileSelectContextValue>(
    () => ({
      isMobile,
      mobileOpen,
      setMobileOpen: handleMobileOpen,
      value,
      onValueChange,
      disabled,
      triggerRef,
    }),
    [isMobile, mobileOpen, handleMobileOpen, value, onValueChange, disabled],
  );

  return (
    <MobileSelectContext.Provider value={ctxValue}>
      <SelectPrimitive.Root
        data-slot="select"
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={disabled}
        open={isMobile ? false : open}
        onOpenChange={isMobile ? undefined : onOpenChange}
        {...props}
      />
    </MobileSelectContext.Provider>
  );
}

function SelectGroup({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  const inSheet = React.useContext(MobileSheetRenderContext);
  if (inSheet) {
    return (
      <div
        data-slot="select-group"
        className={cn("scroll-my-1 p-1", className)}
        {...props}
      />
    );
  }
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  );
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined>
): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") {
        ref(node);
      } else {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    }
  };
}

function SelectTrigger({
  className,
  size = "default",
  children,
  onClick,
  ref,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default";
}) {
  const mobileCtx = React.useContext(MobileSelectContext);
  const isMobile = mobileCtx?.isMobile ?? false;
  const isDisabled = props.disabled || mobileCtx?.disabled;

  return (
    <SelectPrimitive.Trigger
      ref={mergeRefs(ref, mobileCtx?.triggerRef)}
      data-slot="select-trigger"
      data-size={size}
      onClick={(e) => {
        onClick?.(e);
        if (isMobile && !e.defaultPrevented && !isDisabled) {
          e.preventDefault();
          mobileCtx?.setMobileOpen(true);
        }
      }}
      className={cn(
        "flex w-fit items-center justify-between gap-2 rounded-xl border border-input bg-white py-2 pr-3 pl-3.5 text-base whitespace-nowrap transition-colors outline-none select-none hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-11 data-[size=sm]:h-9 data-[size=sm]:rounded-lg sm:text-sm *:data-[slot=select-value]:leading-relaxed *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  align = "center",
  collisionPadding = 8,
  avoidCollisions = true,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  const mobileCtx = React.useContext(MobileSelectContext);
  const { lang } = useTranslation();
  const isMobile = mobileCtx?.isMobile ?? false;

  const titleText = lang === "en" ? "Select an option" : "নির্বাচন করুন";
  const closeAriaLabel = lang === "en" ? "Close" : "বন্ধ করুন";

  return (
    <>
      {/* Always keep Radix SelectContent in fragment on mobile so SelectValue label sync stays intact without mounting resize/blur listeners */}
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-slot="select-content"
          data-align-trigger={position === "item-aligned"}
          collisionPadding={collisionPadding}
          avoidCollisions={avoidCollisions}
          className={cn(
            "relative z-(--z-popover) max-h-(--radix-select-content-available-height) max-w-[calc(100vw-1rem)] min-w-36 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-xl border border-border bg-popover text-popover-foreground shadow-float duration-150 data-[align-trigger=true]:animate-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
            position === "popper" &&
              "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
            className,
          )}
          position={position}
          align={align}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.Viewport
            data-position={position}
            className={cn(
              "p-1",
              position === "popper" &&
                "w-full min-w-(--radix-select-trigger-width)",
            )}
          >
            {children}
          </SelectPrimitive.Viewport>
          <SelectScrollDownButton />
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>

      {isMobile && mobileCtx && (
        <Sheet
          open={mobileCtx.mobileOpen}
          onOpenChange={mobileCtx.setMobileOpen}
        >
          <SheetContent
            side="bottom"
            showCloseButton={false}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              window.requestAnimationFrame(() => {
                mobileCtx.triggerRef.current?.focus({ preventScroll: true });
              });
            }}
            data-slot="mobile-select-sheet"
            className="flex max-h-[min(75vh,32rem)] flex-col gap-0 overflow-hidden rounded-t-2xl border-t border-border bg-white p-0 pb-[env(safe-area-inset-bottom)] supports-[height:100dvh]:max-h-[min(75dvh,32rem)]"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-white px-4 py-3">
              <SheetTitle className="text-base leading-[1.35] font-bold text-foreground">
                {titleText}
              </SheetTitle>
              <SheetClose asChild>
                <button
                  type="button"
                  aria-label={closeAriaLabel}
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <XIcon className="size-4" />
                </button>
              </SheetClose>
              <SheetDescription className="sr-only">
                {titleText}
              </SheetDescription>
            </div>
            <div
              role="listbox"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
            >
              <MobileSheetRenderContext.Provider value={true}>
                {children}
              </MobileSheetRenderContext.Provider>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  const inSheet = React.useContext(MobileSheetRenderContext);
  if (inSheet) {
    return (
      <div
        data-slot="select-label"
        className={cn("px-2.5 py-1.5 text-xs text-muted-foreground", className)}
        {...props}
      />
    );
  }
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-1.5 py-1 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  value,
  disabled,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  const inSheet = React.useContext(MobileSheetRenderContext);
  const mobileCtx = React.useContext(MobileSelectContext);

  if (inSheet && mobileCtx) {
    const isSelected = mobileCtx.value === value;
    return (
      <button
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={disabled}
        data-slot="select-item"
        onClick={() => {
          if (disabled) return;
          mobileCtx.onValueChange?.(value);
          mobileCtx.setMobileOpen(false);
        }}
        className={cn(
          "relative flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-base leading-relaxed outline-none transition-colors",
          isSelected
            ? "bg-brand-mint font-semibold text-primary"
            : "text-foreground hover:bg-accent/70 focus-visible:bg-accent",
          disabled && "pointer-events-none opacity-50",
          className,
        )}
      >
        <span className="truncate">{children}</span>
        {isSelected && <CheckIcon className="size-4 shrink-0 text-primary" />}
      </button>
    );
  }

  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      value={value}
      disabled={disabled}
      className={cn(
        "relative flex w-full cursor-default items-center gap-1.5 rounded-lg py-2 pr-8 pl-2.5 text-base outline-hidden select-none focus:bg-accent focus:text-primary not-data-[variant=destructive]:focus:**:text-primary sm:text-sm data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      {...props}
    >
      <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="pointer-events-none" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  const inSheet = React.useContext(MobileSheetRenderContext);
  if (inSheet) {
    return (
      <hr
        data-slot="select-separator"
        className={cn(
          "pointer-events-none -mx-1 my-1 border-0 border-t border-border",
          className,
        )}
      />
    );
  }
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <ChevronUpIcon />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <ChevronDownIcon />
    </SelectPrimitive.ScrollDownButton>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
