"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Rotate3d,
  ShieldAlert,
  Star,
  Truck,
  ZoomIn,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import type { CatalogProduct, CatalogReview } from "@/lib/fallback-catalog";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";
import { indianPinCodeSchema } from "@/lib/validators";
import { useCartStore } from "@/store/cart";

const LazyModelViewer = dynamic(
  () => import("@/components/ModelViewer").then((mod) => mod.ModelViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex aspect-square w-full items-center justify-center rounded-[24px] border border-foreground/10 bg-muted/40 text-sm text-muted-foreground">
        Loading 3D studio viewer...
      </div>
    ),
  },
);

interface ProductDetailViewProps {
  product: CatalogProduct;
  reviews: CatalogReview[];
  related: CatalogProduct[];
}

export function ProductDetailView({
  product,
  reviews,
  related,
}: ProductDetailViewProps) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants[0]?.id ?? null,
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"gallery" | "3d">("gallery");
  const [zoomed, setZoomed] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "description" | "care" | "shipping"
  >("description");
  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [wishlisted, setWishlisted] = useState(false);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewStatus, setReviewStatus] = useState<{
    type: "idle" | "submitting" | "success" | "error";
    text?: string;
  }>({ type: "idle" });

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0] ??
    null;

  const activePrice = activeVariant?.price_paise ?? product.price_paise;
  const activeStock = activeVariant?.stock ?? product.stock;
  const activeWeight = activeVariant?.weight_grams ?? product.weight_grams;
  const activeMaterial = activeVariant?.material ?? product.material ?? "PLA";
  const activeSku = activeVariant?.sku ?? product.sku ?? product.slug;

  const images =
    product.images.length > 0
      ? product.images
      : ["/images/products/metro-articulated-dragon.webp"];
  const mainImage = images[activeImageIndex] ?? images[0];

  const discountPercent =
    product.compare_at_price_paise &&
    product.compare_at_price_paise > activePrice
      ? Math.round(
          ((product.compare_at_price_paise - activePrice) /
            product.compare_at_price_paise) *
            100,
        )
      : 0;

  const dimensionsCm = product.dimensions_mm
    ? `${(product.dimensions_mm.x / 10).toFixed(1)} × ${(product.dimensions_mm.y / 10).toFixed(1)} × ${(product.dimensions_mm.z / 10).toFixed(1)} cm`
    : "Custom";

  const starCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));

  function addSelectedToCart(openDrawer: boolean) {
    addItem(
      {
        productId: product.id,
        variantId: activeVariant?.id ?? null,
        slug: product.slug,
        name: product.name,
        variantName: activeVariant?.name ?? activeMaterial,
        imageUrl: mainImage,
        unitPricePaise: activePrice,
        quantity,
        maxStock: Math.max(1, activeStock),
      },
      openDrawer,
    );
  }

  function handleBuyNow() {
    addSelectedToCart(false);
    router.push("/checkout");
  }

  async function handleWishlistToggle() {
    const response = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        variantId: activeVariant?.id ?? null,
      }),
    });
    if (response.status === 401) {
      router.push(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    if (response.ok) {
      const data = (await response.json()) as { wishlisted?: boolean };
      if (typeof data.wishlisted === "boolean") {
        setWishlisted(data.wishlisted);
      }
    }
  }

  function handleCheckPincode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = indianPinCodeSchema.safeParse(pincode);
    if (!parsed.success) {
      setPincodeResult({
        ok: false,
        text: parsed.error.issues[0]?.message ?? "Invalid PIN code",
      });
      return;
    }

    const pin = parsed.data;
    const firstDigit = pin[0];
    const isSouthOrWestMetro = firstDigit === "5" || firstDigit === "4" || firstDigit === "6";
    const eta = isSouthOrWestMetro ? "2-4 business days" : "4-6 business days";
    const feeText =
      activePrice >= STORE_CONFIG.freeShippingThresholdPaise
        ? "FREE shipping eligible"
        : `${formatInr(STORE_CONFIG.flatShippingPaise)} est. (Free above ${formatInr(STORE_CONFIG.freeShippingThresholdPaise)})`;

    setPincodeResult({
      ok: true,
      text: `Deliverable to ${pin} · Est. ${eta} from ${STORE_CONFIG.pickupCity} · ${feeText}`,
    });
  }

  async function handleReviewSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviewStatus({ type: "submitting" });

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          body: reviewBody,
        }),
      });

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`);
        return;
      }

      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setReviewStatus({
          type: "error",
          text: payload.error ?? "Unable to submit review.",
        });
        return;
      }

      setReviewStatus({
        type: "success",
        text:
          payload.message ??
          "Submitted! Reviews appear after quick studio moderation.",
      });
      setReviewTitle("");
      setReviewBody("");
    } catch {
      setReviewStatus({
        type: "error",
        text: "Network error while submitting review.",
      });
    }
  }

  const whatsappText = encodeURIComponent(
    `Hi ${STORE_CONFIG.name}! I'm interested in "${product.name}" (${activeVariant?.name ?? activeMaterial}).`,
  );

  return (
    <div
      style={
        {
          "--c": product.hero_theme.c,
          "--bg": product.hero_theme.bg,
          "--c2": product.hero_theme.c2,
        } as React.CSSProperties
      }
      className="min-h-screen bg-[radial-gradient(circle_at_12%_10%,var(--c2)_0%,transparent_42%),var(--background)] pb-24 md:pb-12"
    >
      <div className="mx-auto max-w-6xl space-y-14 px-4 py-6 sm:px-6 sm:py-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground"
        >
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-foreground">
            Shop
          </Link>
          {product.category ? (
            <>
              <span>/</span>
              <Link
                href={`/products?collection=${product.category.slug}`}
                className="hover:text-foreground"
              >
                {product.category.name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span className="font-semibold text-foreground">{product.name}</span>
        </nav>

        {/* Main 2-column showcase */}
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Gallery & 3D Tab */}
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Product media view"
                className="inline-flex rounded-full border border-foreground/10 bg-card p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "gallery"}
                  onClick={() => setViewMode("gallery")}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                    viewMode === "gallery"
                      ? "bg-[var(--c)] text-[#fffdf9]"
                      : "text-foreground/75 hover:text-foreground"
                  }`}
                >
                  Photos
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "3d"}
                  onClick={() => setViewMode("3d")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                    viewMode === "3d"
                      ? "bg-[var(--c)] text-[#fffdf9]"
                      : "text-foreground/75 hover:text-foreground"
                  }`}
                >
                  <Rotate3d className="size-3.5" aria-hidden="true" />
                  3D View
                </button>
              </div>

              {viewMode === "gallery" ? (
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-foreground/10 bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                >
                  <ZoomIn className="size-3.5" aria-hidden="true" />
                  {zoomed ? "Reset zoom" : "Zoom"}
                </button>
              ) : null}
            </div>

            {viewMode === "gallery" ? (
              <div className="space-y-3">
                <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[28px] border border-foreground/10 bg-[radial-gradient(circle_at_50%_55%,var(--c2)_0%,var(--card)_72%)] p-6 shadow-xs">
                  <Image
                    src={mainImage}
                    alt={product.name}
                    width={640}
                    height={640}
                    priority
                    onClick={() => setZoomed((z) => !z)}
                    className={`h-full w-full cursor-zoom-in rounded-[20px] object-contain transition-transform duration-300 ${
                      zoomed ? "scale-135 cursor-zoom-out" : "scale-100"
                    }`}
                  />
                </div>

                {images.length > 1 ? (
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {images.map((img, idx) => (
                      <button
                        key={img + idx}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        aria-label={`View image ${idx + 1}`}
                        className={`size-20 shrink-0 overflow-hidden rounded-2xl border bg-card p-1.5 ${
                          idx === activeImageIndex
                            ? "border-[var(--c)] ring-2 ring-[var(--c)]/30"
                            : "border-foreground/10"
                        }`}
                      >
                        <Image
                          src={img}
                          alt={`${product.name} thumbnail ${idx + 1}`}
                          width={80}
                          height={80}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <LazyModelViewer
                modelUrl={product.model_url}
                posterUrl={mainImage}
                name={product.name}
              />
            )}
          </div>

          {/* Right: Purchase & Spec Column */}
          <div className="space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[var(--c)]/12 px-3 py-1 text-xs font-bold text-[var(--c)]">
                  {product.category?.name ?? "Studio Print"}
                </span>

                <button
                  type="button"
                  onClick={handleWishlistToggle}
                  aria-label="Save to wishlist"
                  className="inline-flex items-center gap-1.5 rounded-full border border-foreground/10 bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                >
                  <Heart
                    className={`size-3.5 ${
                      wishlisted ? "fill-[var(--c)] text-[var(--c)]" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>{wishlisted ? "Saved" : "Wishlist"}</span>
                </button>
              </div>

              <h1 className="font-marker text-3xl leading-tight tracking-tight sm:text-4xl">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 border border-foreground/10">
                  <Star
                    className="size-3.5 fill-[var(--c)] text-[var(--c)]"
                    aria-hidden="true"
                  />
                  <strong>{product.rating_avg.toFixed(1)}</strong>
                  <span className="text-muted-foreground">
                    ({Math.max(product.review_count, reviews.length)} reviews)
                  </span>
                </span>
                <span className="font-mono text-muted-foreground">
                  SKU: {activeSku}
                </span>
              </div>
            </div>

            {/* Price & Stock */}
            <div className="flex flex-wrap items-baseline gap-3 rounded-[22px] border border-foreground/10 bg-card p-4">
              <span className="text-3xl font-extrabold tracking-tight">
                {formatInr(activePrice)}
              </span>
              {product.compare_at_price_paise &&
              product.compare_at_price_paise > activePrice ? (
                <span className="text-base text-muted-foreground line-through">
                  {formatInr(product.compare_at_price_paise)}
                </span>
              ) : null}
              {discountPercent > 0 ? (
                <span className="rounded-full bg-[var(--c)] px-2.5 py-0.5 text-xs font-bold text-[#fffdf9]">
                  Save {discountPercent}%
                </span>
              ) : null}
              <span className="ml-auto text-xs font-semibold text-muted-foreground">
                {STORE_CONFIG.gstIncluded ? "Incl. of GST" : "+ GST"}
              </span>
            </div>

            {/* Stock badge */}
            <div className="flex items-center gap-2 text-xs font-semibold">
              <CheckCircle2
                className={`size-4 ${
                  activeStock > 0 ? "text-emerald-600" : "text-destructive"
                }`}
                aria-hidden="true"
              />
              {activeStock > 5 ? (
                <span className="text-emerald-700">
                  In stock ({activeStock} print slots ready) · Dispatches in{" "}
                  {product.processing_days}
                </span>
              ) : activeStock > 0 ? (
                <span className="text-amber-700">
                  Only {activeStock} left in this variant!
                </span>
              ) : (
                <span className="text-destructive">Currently out of stock</span>
              )}
            </div>

            {/* Variant Pickers */}
            {product.variants.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold tracking-wider text-muted-foreground uppercase">
                    Colour &amp; Variant
                  </span>
                  <span className="font-semibold text-foreground">
                    {activeVariant?.name}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const selected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                        }}
                        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${
                          selected
                            ? "border-[var(--c)] bg-[var(--c)]/10 text-foreground ring-2 ring-[var(--c)]/30"
                            : "border-foreground/15 bg-card text-foreground/85 hover:bg-muted"
                        }`}
                      >
                        {variant.color ? (
                          <span
                            style={{ backgroundColor: variant.color }}
                            className="size-3.5 rounded-full border border-foreground/25"
                          />
                        ) : null}
                        <span>{variant.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Quantity & Action CTAs */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex h-12 items-center rounded-full border border-foreground/15 bg-card px-2">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <Minus className="size-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-9 text-center text-sm font-bold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= Math.max(1, activeStock)}
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))
                    }
                    className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={() => addSelectedToCart(true)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--c)] px-6 text-sm font-bold text-[#fffdf9] shadow-md transition-transform hover:scale-[1.01] disabled:opacity-50"
                >
                  {activeStock > 0 ? "Add to Cart" : "Out of Stock"}
                </button>

                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={handleBuyNow}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-foreground px-6 text-sm font-bold text-background transition-transform hover:scale-[1.01] disabled:opacity-50"
                >
                  Buy Now
                </button>
              </div>

              <a
                href={`${STORE_CONFIG.contact.whatsappUrl}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-foreground/15 bg-card text-xs font-bold hover:bg-muted"
              >
                <MessageCircle className="size-4 text-emerald-600" aria-hidden="true" />
                Ask about custom colours or bulk orders on WhatsApp
              </a>
            </div>

            {/* Pincode Delivery Checker */}
            <div className="space-y-2.5 rounded-[22px] border border-foreground/10 bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Truck className="size-4 text-[var(--c)]" aria-hidden="true" />
                <span>Check Delivery ETA by Indian PIN Code</span>
              </div>
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <label htmlFor="pincode-check" className="sr-only">
                  Enter 6-digit PIN code
                </label>
                <input
                  id="pincode-check"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="e.g. 560001"
                  className="h-9 flex-1 rounded-full border border-foreground/15 bg-background px-4 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <button
                  type="submit"
                  className="h-9 rounded-full bg-foreground px-4 text-xs font-bold text-background"
                >
                  Check
                </button>
              </form>
              {pincodeResult ? (
                <p
                  className={`text-xs font-medium ${
                    pincodeResult.ok ? "text-emerald-700" : "text-destructive"
                  }`}
                >
                  {pincodeResult.text}
                </p>
              ) : null}
            </div>

            {/* Product Spec Table (all fields from user guide) */}
            <div className="overflow-hidden rounded-[22px] border border-foreground/10 bg-card">
              <div className="border-b border-border px-4 py-3 text-xs font-bold tracking-wider uppercase">
                Print Specifications
              </div>
              <dl className="divide-y divide-border text-xs sm:text-sm">
                <div className="grid grid-cols-2 px-4 py-2.5">
                  <dt className="text-muted-foreground">Material</dt>
                  <dd className="font-semibold">{activeMaterial}</dd>
                </div>
                <div className="grid grid-cols-2 px-4 py-2.5">
                  <dt className="text-muted-foreground">Dimensions</dt>
                  <dd className="font-semibold">{dimensionsCm}</dd>
                </div>
                <div className="grid grid-cols-2 px-4 py-2.5">
                  <dt className="text-muted-foreground">Weight</dt>
                  <dd className="font-semibold">{activeWeight} grams</dd>
                </div>
                <div className="grid grid-cols-2 px-4 py-2.5">
                  <dt className="text-muted-foreground">Finish</dt>
                  <dd className="font-semibold">{product.finish}</dd>
                </div>
                <div className="grid grid-cols-2 px-4 py-2.5">
                  <dt className="text-muted-foreground">Layer Height &amp; Time</dt>
                  <dd className="font-semibold">
                    {product.layer_height_mm} mm · ~{product.print_time_hours} hrs
                  </dd>
                </div>
                <div className="grid grid-cols-2 px-4 py-2.5">
                  <dt className="text-muted-foreground">Customisation</dt>
                  <dd className="font-semibold">
                    {product.is_customizable
                      ? "Available (custom colours/text)"
                      : "Standard curated finish"}
                  </dd>
                </div>
                <div className="grid grid-cols-2 px-4 py-2.5">
                  <dt className="text-muted-foreground">Processing &amp; Shipping</dt>
                  <dd className="font-semibold">{product.processing_days}</dd>
                </div>
              </dl>
              <div className="flex items-start gap-2 border-t border-border bg-muted/45 px-4 py-3 text-xs text-muted-foreground">
                <ShieldAlert
                  className="mt-0.5 size-4 shrink-0 text-[var(--c)]"
                  aria-hidden="true"
                />
                <span>{product.safety_note}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Info Tabs */}
        <section className="rounded-[26px] border border-foreground/10 bg-card p-6">
          <div
            role="tablist"
            aria-label="Product details tabs"
            className="flex flex-wrap gap-2 border-b border-border pb-4"
          >
            {(
              [
                { id: "description", label: "Description" },
                { id: "care", label: "Care Instructions" },
                { id: "shipping", label: "Shipping & Returns" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? "bg-[var(--c)] text-[#fffdf9]"
                    : "bg-muted text-foreground hover:bg-secondary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pt-4 text-sm leading-relaxed text-muted-foreground">
            {activeTab === "description" ? <p>{product.description}</p> : null}
            {activeTab === "care" ? <p>{product.care_instructions}</p> : null}
            {activeTab === "shipping" ? (
              <p>
                Printed to order and dispatched within {product.processing_days}{" "}
                from {STORE_CONFIG.pickupCity} via Shiprocket. Free shipping
                above {formatInr(STORE_CONFIG.freeShippingThresholdPaise)}.
                Transit damage is covered for 48 hours with unboxing photo proof.
              </p>
            ) : null}
          </div>
        </section>

        {/* Reviews Breakdown + Form */}
        <section
          aria-labelledby="product-reviews-heading"
          className="grid gap-8 rounded-[26px] border border-foreground/10 bg-card p-6 lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-5">
            <h2 id="product-reviews-heading" className="font-marker text-2xl">
              CUSTOMER REVIEWS
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-4xl font-extrabold">
                {product.rating_avg.toFixed(1)}
              </span>
              <div className="text-xs text-muted-foreground">
                <div className="flex text-[var(--c)]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="size-4 fill-[var(--c)]"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="mt-1">
                  Based on {Math.max(product.review_count, reviews.length)} ratings
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              {starCounts.map((row) => {
                const pct =
                  reviews.length > 0
                    ? Math.round((row.count / reviews.length) * 100)
                    : row.stars === 5
                      ? 85
                      : 15;
                return (
                  <div key={row.stars} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-semibold">{row.stars}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[var(--c)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="space-y-3 border-t border-border pt-4"
            >
              <p className="text-xs font-bold uppercase">Write a Review</p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setReviewRating(star)}
                    className="p-0.5"
                  >
                    <Star
                      className={`size-5 ${
                        star <= reviewRating
                          ? "fill-[var(--c)] text-[var(--c)]"
                          : "text-muted-foreground/35"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (e.g. Crisp joints!)"
                className="h-9 w-full rounded-full border border-foreground/15 bg-background px-4 text-xs outline-none"
              />
              <textarea
                required
                minLength={10}
                maxLength={1000}
                rows={3}
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                placeholder="How does the finish look on your desk?"
                className="w-full rounded-2xl border border-foreground/15 bg-background p-3 text-xs outline-none"
              />
              <button
                type="submit"
                disabled={reviewStatus.type === "submitting"}
                className="h-9 rounded-full bg-foreground px-5 text-xs font-bold text-background disabled:opacity-50"
              >
                {reviewStatus.type === "submitting"
                  ? "Submitting..."
                  : "Submit Review"}
              </button>
              {reviewStatus.text ? (
                <p
                  className={`text-xs font-medium ${
                    reviewStatus.type === "error"
                      ? "text-destructive"
                      : "text-emerald-700"
                  }`}
                >
                  {reviewStatus.text}
                </p>
              ) : null}
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Be the first buyer to review this print!
              </p>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-border bg-background/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold">{rev.author_name}</span>
                    {rev.is_verified_purchase ? (
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-700">
                        Verified Buyer
                      </span>
                    ) : null}
                  </div>
                  {rev.title ? (
                    <h3 className="mt-1.5 text-sm font-bold">{rev.title}</h3>
                  ) : null}
                  {rev.body ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {rev.body}
                    </p>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 ? (
          <section aria-labelledby="pairs-well-heading" className="space-y-5">
            <h2 id="pairs-well-heading" className="font-marker text-2xl sm:text-3xl">
              PAIRS WELL WITH
            </h2>
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* Sticky mobile Add-to-Cart bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md md:hidden">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            {activeVariant?.name ?? product.name}
          </p>
          <p className="text-base font-extrabold">{formatInr(activePrice)}</p>
        </div>
        <button
          type="button"
          disabled={activeStock <= 0}
          onClick={() => addSelectedToCart(true)}
          className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--c)] px-6 text-sm font-bold text-[#fffdf9] disabled:opacity-50"
        >
          {activeStock > 0 ? "Add to Cart" : "Sold Out"}
        </button>
      </div>
    </div>
  );
}
