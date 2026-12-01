"use client";

import { Gift, House, PackageSearch, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toBanglaDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCartStore, useCartTotals } from "@/stores/cart.store";

const HIDDEN_ON = ["/checkout", "/cart", "/products", "/order-success"];

export default function MobileBottomBar() {
  const pathname = usePathname();
  const { itemCount } = useCartTotals();
  const setCartOpen = useCartStore((s) => s.setOpen);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  const items = [
    { label: "হোম", href: "/", icon: House },
    { label: "শপ", href: "/shop", icon: Store },
    { label: "অফার", href: "/offers", icon: Gift },
    { label: "ট্র্যাক", href: "/track-order", icon: PackageSearch },
  ];

  const itemClass =
    "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium leading-snug transition-colors";

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(31_26_23/0.18)] backdrop-blur lg:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                itemClass,
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="size-5" strokeWidth={active ? 2.4 : 2} />
              {item.label}
              {active && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className={cn(itemClass, "text-muted-foreground")}
        >
          <span className="relative">
            <ShoppingBag className="size-5" />
            {mounted && itemCount > 0 && (
              <span className="absolute -top-2 -right-3 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] font-bold leading-snug text-white">
                {toBanglaDigits(itemCount)}
              </span>
            )}
          </span>
          কার্ট
        </button>
      </div>
    </nav>
  );
}
