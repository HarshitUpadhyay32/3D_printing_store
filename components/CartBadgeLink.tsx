"use client";

import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/cart";

export function CartBadgeLink() {
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const totalItems = useCartStore((state) => state.getTotalItems());
  const openDrawer = useCartStore((state) => state.openDrawer);
  const count = hasHydrated ? totalItems : 0;

  return (
    <button
      type="button"
      onClick={openDrawer}
      aria-label={`Open shopping cart with ${count} items`}
      className="inline-flex h-8 items-center gap-2 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ShoppingBag className="size-3.5" aria-hidden="true" />
      <span>Cart</span>
      <span className="inline-flex size-5 items-center justify-center rounded-full bg-background text-[11px] leading-none font-bold text-foreground">
        {count}
      </span>
    </button>
  );
}
