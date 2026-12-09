"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";
import { useCartStore } from "@/store/cart";

export function CartDrawer() {
  const isOpen = useCartStore((state) => state.isDrawerOpen);
  const closeDrawer = useCartStore((state) => state.closeDrawer);
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const appliedCoupon = useCartStore((state) => state.appliedCoupon);
  const getSubtotalPaise = useCartStore((state) => state.getSubtotalPaise);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeDrawer();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeDrawer]);

  if (!isOpen) {
    return null;
  }

  const safeItems = hasHydrated ? items : [];
  const subtotalPaise = hasHydrated ? getSubtotalPaise() : 0;
  const discountPaise = appliedCoupon?.discountPaise ?? 0;
  const afterDiscount = Math.max(0, subtotalPaise - discountPaise);
  const remainingForFreeShipping = Math.max(
    0,
    STORE_CONFIG.freeShippingThresholdPaise - afterDiscount,
  );
  const shippingProgress = Math.min(
    100,
    Math.round(
      (afterDiscount / STORE_CONFIG.freeShippingThresholdPaise) * 100,
    ),
  );
  const shippingEstimate =
    safeItems.length === 0 || remainingForFreeShipping === 0
      ? 0
      : STORE_CONFIG.flatShippingPaise;
  const totalEstimate = afterDiscount + shippingEstimate;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
    >
      <button
        type="button"
        aria-label="Close cart overlay"
        onClick={closeDrawer}
        className="flex-1 cursor-default"
      />

      <div className="flex h-full w-full max-w-md flex-col border-l border-border bg-background shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="size-5 text-primary" aria-hidden="true" />
            <h2 className="text-base font-bold">Your Cart</h2>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
            className="inline-flex size-8 items-center justify-center rounded-full border border-border hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="border-b border-border bg-muted/40 px-5 py-3">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium">
            <Truck className="size-4 text-primary" aria-hidden="true" />
            {remainingForFreeShipping === 0 && safeItems.length > 0 ? (
              <span>You unlocked FREE Pan-India shipping!</span>
            ) : (
              <span>
                Add{" "}
                <strong>
                  {formatInr(
                    safeItems.length === 0
                      ? STORE_CONFIG.freeShippingThresholdPaise
                      : remainingForFreeShipping,
                  )}
                </strong>{" "}
                more for free shipping
              </span>
            )}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-border">
            <div
              style={{ width: `${safeItems.length === 0 ? 0 : shippingProgress}%` }}
              className="h-full rounded-full bg-primary transition-all duration-300"
            />
          </div>
        </div>

        {/* Line items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {safeItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <div className="inline-flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ShoppingBag className="size-6" aria-hidden="true" />
              </div>
              <p className="font-semibold">Your cart is empty</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                Explore articulated dragons, desk buddies, and tactile clickers
                fresh off our print beds.
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className="mt-2 inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
              >
                Browse Prints
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {safeItems.map((item) => (
                <li
                  key={`${item.productId}-${item.variantId ?? "default"}`}
                  className="flex gap-3.5 rounded-[20px] border border-border bg-card p-3"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeDrawer}
                    className="size-20 shrink-0 overflow-hidden rounded-2xl bg-muted/40 p-1.5"
                  >
                    <Image
                      src={
                        item.imageUrl ??
                        "/images/products/metro-articulated-dragon.webp"
                      }
                      alt={item.name}
                      width={80}
                      height={80}
                      className="h-full w-full object-contain"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeDrawer}
                          className="block truncate text-sm font-bold hover:underline"
                        >
                          {item.name}
                        </Link>
                        {item.variantName ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {item.variantName}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.variantId)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-border bg-background">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity - 1,
                              item.variantId,
                            )
                          }
                          aria-label={`Decrease quantity for ${item.name}`}
                          className="inline-flex size-7 items-center justify-center rounded-full hover:bg-muted"
                        >
                          <Minus className="size-3" aria-hidden="true" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity + 1,
                              item.variantId,
                            )
                          }
                          disabled={item.quantity >= item.maxStock}
                          aria-label={`Increase quantity for ${item.name}`}
                          className="inline-flex size-7 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"
                        >
                          <Plus className="size-3" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-sm font-bold">
                        {formatInr(item.unitPricePaise * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary footer */}
        {safeItems.length > 0 ? (
          <div className="space-y-3 border-t border-border bg-card px-5 py-4">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatInr(subtotalPaise)}</span>
              </div>
              {discountPaise > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatInr(discountPaise)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping estimate</span>
                <span>
                  {shippingEstimate === 0
                    ? "FREE"
                    : formatInr(shippingEstimate)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold">
                <span>Estimated Total</span>
                <span>{formatInr(totalEstimate)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background text-sm font-semibold hover:bg-muted"
              >
                View Cart
              </Link>
              <Link
                href="/checkout"
                prefetch={false}
                onClick={closeDrawer}
                className="inline-flex h-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground hover:opacity-95"
              >
                Checkout
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
