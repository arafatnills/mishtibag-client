"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "@/lib/i18n";
import { useCartStore } from "@/stores/cart.store";

export function MixedCartDialog() {
  const { t, pick } = useTranslation();
  const conflict = useCartStore((s) => s.mixedCartConflict);
  const replaceCartWithPending = useCartStore((s) => s.replaceCartWithPending);
  const dismissMixedCartConflict = useCartStore(
    (s) => s.dismissMixedCartConflict,
  );

  const productName = conflict
    ? pick(conflict.product.nameBn, conflict.product.nameEn)
    : "";

  return (
    <Dialog
      open={Boolean(conflict)}
      onOpenChange={(open) => {
        if (!open) dismissMixedCartConflict();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2 text-amber-700">
            <AlertTriangle className="size-5 shrink-0" strokeWidth={1.75} />
            <DialogTitle className="text-base">
              {t("availability.mixedCart.title")}
            </DialogTitle>
          </div>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {conflict?.targetStatus === "PRE_ORDER"
              ? t("availability.mixedCart.descToPreorder")
              : t("availability.mixedCart.descToAvailable")}
            {productName ? (
              <span className="mt-1.5 block font-medium text-foreground">
                {productName}
              </span>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={dismissMixedCartConflict}
          >
            {t("availability.mixedCart.cancel")}
          </Button>
          <Button type="button" onClick={replaceCartWithPending}>
            {t("availability.mixedCart.replace")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
