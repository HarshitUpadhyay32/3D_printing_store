"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";
import { useCartStore } from "@/store/cart";

interface StockCheckResponseItem {
  productId: string;
  variantId: string | null;
  unitPricePaise: number;
  maxStock: number;
  available: boolean;
  insufficientStock?: boolean;
  name: string;
}

export function CartPageClient() {
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const items = useCartStore((state) => state.items);
  const savedItems = useCartStore((state) => state.savedItems);
  const appliedCoupon = useCartStore((state) => state.appliedCoupon);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const saveForLater = useCartStore((state) => state.saveForLater);
  const moveToCart = useCartStore((state) => state.moveToCart);
  const removeSavedItem = useCartStore((state) => state.removeSavedItem);
  const syncStockAndPrices = useCartStore((state) => state.syncStockAndPrices);
  const setAppliedCoupon = useCartStore((state) => state.setAppliedCoupon);
  const getSubtotalPaise = useCartStore((state) => state.getSubtotalPaise);

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [stockWarnings, setStockWarnings] = useState<string[]>([]);

  useEffect(() => {
    if (!hasHydrated || items.length === 0) return;
    let active = true;

    fetch("/api/cart/check-stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: StockCheckResponseItem[] } | null) => {
        if (!active || !data?.items) return;
        const warnings: string[] = [];
        for (const checked of data.items) {
          if (!checked.available) {
            warnings.push(`"${checked.name}" is currently out of stock.`);
          } else if (checked.insufficientStock) {
            warnings.push(
              `Adjusted "${checked.name}" quantity to available stock (${checked.maxStock}).`,
            );
          }
        }
        setStockWarnings(warnings);
        syncStockAndPrices(
          data.items.map((u) => ({
            productId: u.productId,
            variantId: u.variantId,
            unitPricePaise: u.unitPricePaise,
            maxStock: u.maxStock,
          })),
        );
      })
      .catch(() => {
        // Non-blocking stock check
      });

    return () => {
      active = false;
    };
    // Run once after cart hydration
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasHydrated]);

  const safeItems = hasHydrated ? items : [];
  const safeSaved = hasHydrated ? savedItems : [];
  const subtotalPaise = hasHydrated ? getSubtotalPaise() : 0;
  const discountPaise = Math.min(
    subtotalPaise,
    appliedCoupon?.discountPaise ?? 0,
  );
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

  async function handleApplyCoupon(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponChecking(true);
    setCouponError(null);

    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalPaise }),
      });
      const payload = (await response.json()) as {
        valid?: boolean;
        code?: string;
        discountPaise?: number;
        label?: string;
        error?: string;
      };

      if (!response.ok || !payload.valid || !payload.code) {
        setCouponError(payload.error ?? "Invalid coupon code.");
        return;
      }

      setAppliedCoupon({
        code: payload.code,
        discountPaise: payload.discountPaise ?? 0,
        label: payload.label ?? "Discount applied",
      });
      setCouponInput("");
    } catch {
      setCouponError("Unable to validate coupon right now.");
    } finally {
      setCouponChecking(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <p className="font-serif-accent text-lg italic text-primary">
          {STORE_CONFIG.name} · Pan-India Dispatch
        </p>
        <h1 className="font-marker text-3xl tracking-tight sm:text-5xl">
          YOUR CART
        </h1>
      </div>

      {stockWarnings.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[22px] border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">Stock update notice</p>
            <ul className="list-disc pl-4 text-xs">
              {stockWarnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {safeItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[28px] border border-dashed border-foreground/20 bg-card px-6 py-16 text-center">
          <div className="inline-flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShoppingBag className="size-7" aria-hidden="true" />
          </div>
          <h2 className="font-marker text-2xl">YOUR CART IS EMPTY</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Add an articulated dragon, desk buddy, or clicker keychain — free
            shipping starts at{" "}
            {formatInr(STORE_CONFIG.freeShippingThresholdPaise)}.
          </p>
          <Link
            href="/products"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground"
          >
            <span>Explore Shop</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Line items */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-[22px] border border-foreground/10 bg-card p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
                <Truck className="size-4 text-primary" aria-hidden="true" />
                {remainingForFreeShipping === 0 ? (
                  <span>You unlocked FREE shipping across India!</span>
                ) : (
                  <span>
                    Add <strong>{formatInr(remainingForFreeShipping)}</strong>{" "}
                    more for free shipping
                  </span>
                )}
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                <div
                  style={{ width: `${shippingProgress}%` }}
                  className="h-full rounded-full bg-primary transition-all duration-300"
                />
              </div>
            </div>

            <ul className="space-y-3">
              {safeItems.map((item) => (
                <li
                  key={`${item.productId}-${item.variantId ?? "default"}`}
                  className="flex flex-col gap-4 rounded-[24px] border border-foreground/10 bg-card p-4 sm:flex-row sm:items-center"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="size-24 shrink-0 overflow-hidden rounded-2xl bg-muted/40 p-2"
                  >
                    <Image
                      src={
                        item.imageUrl ??
                        "/images/products/metro-articulated-dragon.webp"
                      }
                      alt={item.name}
                      width={96}
                      height={96}
                      className="h-full w-full object-contain"
                    />
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1">
                    <Link
                      href={`/products/${item.slug}`}
                      className="block truncate text-base font-bold hover:underline"
                    >
                      {item.name}
                    </Link>
                    {item.variantName ? (
                      <p className="text-xs text-muted-foreground">
                        {item.variantName}
                      </p>
                    ) : null}
                    <p className="text-xs font-semibold text-foreground/75">
                      {formatInr(item.unitPricePaise)} each
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => saveForLater(item.productId, item.variantId)}
                        className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground"
                      >
                        <Bookmark className="size-3.5" aria-hidden="true" />
                        Save for later
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.variantId)}
                        className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="inline-flex items-center rounded-full border border-foreground/15 bg-background">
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
                        className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() =>
                          updateQuantity(
                            item.productId,
                            item.quantity + 1,
                            item.variantId,
                          )
                        }
                        aria-label={`Increase quantity for ${item.name}`}
                        className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="text-base font-extrabold">
                      {formatInr(item.unitPricePaise * item.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: Coupon & Order Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-[26px] border border-foreground/10 bg-card p-6 shadow-xs">
              <h2 className="font-marker text-2xl">ORDER SUMMARY</h2>

              {/* Coupon form */}
              <div className="space-y-2">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <label htmlFor="cart-coupon" className="sr-only">
                    Coupon code
                  </label>
                  <div className="relative flex-1">
                    <Tag
                      className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      id="cart-coupon"
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Try WELCOME10"
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background pr-3 pl-9 text-xs font-semibold uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={couponChecking}
                    className="h-10 rounded-full bg-foreground px-5 text-xs font-bold text-background disabled:opacity-50"
                  >
                    {couponChecking ? "Checking..." : "Apply"}
                  </button>
                </form>

                {couponError ? (
                  <p className="text-xs font-medium text-destructive">
                    {couponError}
                  </p>
                ) : null}

                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-full bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
                    <span>
                      {appliedCoupon.code} ({appliedCoupon.label})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      aria-label="Remove coupon"
                      className="rounded-full p-0.5 hover:bg-emerald-500/20"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Totals */}
              <div className="space-y-2.5 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatInr(subtotalPaise)}</span>
                </div>
                {discountPaise > 0 ? (
                  <div className="flex justify-between font-medium text-emerald-700">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span>-{formatInr(discountPaise)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-muted-foreground">
                  <span>Estimated Shipping</span>
                  <span>
                    {shippingEstimate === 0
                      ? "FREE"
                      : formatInr(shippingEstimate)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-lg font-extrabold">
                  <span>Estimated Total</span>
                  <span>{formatInr(totalEstimate)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {STORE_CONFIG.gstIncluded
                    ? "All prices inclusive of GST. Final shipping calculated by PIN code at checkout."
                    : "GST and exact Shiprocket shipping shown at checkout."}
                </p>
              </div>

              <Link
                href="/checkout"
                prefetch={false}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-md transition-transform hover:scale-[1.01]"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Saved for later */}
      {safeSaved.length > 0 ? (
        <section aria-labelledby="saved-items-heading" className="space-y-4">
          <h2 id="saved-items-heading" className="font-marker text-2xl">
            SAVED FOR LATER ({safeSaved.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {safeSaved.map((item) => (
              <div
                key={`saved-${item.productId}-${item.variantId ?? "default"}`}
                className="flex items-center gap-3 rounded-[22px] border border-foreground/10 bg-card p-3.5"
              >
                <Image
                  src={
                    item.imageUrl ??
                    "/images/products/metro-articulated-dragon.webp"
                  }
                  alt={item.name}
                  width={64}
                  height={64}
                  className="size-16 shrink-0 rounded-xl object-contain"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{item.name}</p>
                  <p className="text-xs font-semibold text-primary">
                    {formatInr(item.unitPricePaise)}
                  </p>
                  <div className="mt-1.5 flex gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => moveToCart(item.productId, item.variantId)}
                      className="font-bold hover:underline"
                    >
                      Move to cart
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        removeSavedItem(item.productId, item.variantId)
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
