"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Plus } from "lucide-react";
import type { CatalogProduct } from "@/lib/fallback-catalog";
import { formatInr } from "@/lib/utils";
import { useCartStore } from "@/store/cart";

interface ProductCardProps {
  product: CatalogProduct;
  initialWishlisted?: boolean;
}

export function ProductCard({
  product,
  initialWishlisted = false,
}: ProductCardProps) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const defaultVariant = product.variants[0] ?? null;
  const pricePaise = defaultVariant?.price_paise ?? product.price_paise;
  const stock = defaultVariant?.stock ?? product.stock;
  const imageSrc =
    product.images[0] ??
    product.hero_image_url ??
    "/images/products/metro-articulated-dragon.webp";

  const discountPercent =
    product.compare_at_price_paise &&
    product.compare_at_price_paise > pricePaise
      ? Math.round(
          ((product.compare_at_price_paise - pricePaise) /
            product.compare_at_price_paise) *
            100,
        )
      : 0;

  function handleQuickAdd() {
    addItem({
      productId: product.id,
      variantId: defaultVariant?.id ?? null,
      slug: product.slug,
      name: product.name,
      variantName: defaultVariant?.name ?? product.material,
      imageUrl: imageSrc,
      unitPricePaise: pricePaise,
      quantity: 1,
      maxStock: Math.max(1, stock),
    });
  }

  async function handleToggleWishlist() {
    if (wishlistBusy) return;
    setWishlistBusy(true);
    try {
      const response = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          variantId: defaultVariant?.id ?? null,
        }),
      });
      if (response.status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(`/products/${product.slug}`)}`,
        );
        return;
      }
      if (response.ok) {
        const data = (await response.json()) as { wishlisted?: boolean };
        if (typeof data.wishlisted === "boolean") {
          setWishlisted(data.wishlisted);
        }
      }
    } finally {
      setWishlistBusy(false);
    }
  }

  return (
    <article
      style={
        {
          "--c": product.hero_theme.c,
          "--c2": product.hero_theme.c2,
        } as React.CSSProperties
      }
      className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-foreground/10 bg-card p-3.5 shadow-[0_12px_28px_-22px_rgba(23,17,14,0.28)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--c)]/50 hover:shadow-[0_24px_45px_-26px_rgba(23,17,14,0.34)] sm:p-4"
    >
      {/* Top badges & Wishlist heart */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {product.material ? (
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
              {product.material}
            </span>
          ) : null}
          {discountPercent > 0 ? (
            <span className="rounded-full bg-[var(--c)] px-2 py-0.5 text-[10px] font-bold text-[#fffdf9]">
              -{discountPercent}%
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleToggleWishlist}
          disabled={wishlistBusy}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          className="inline-flex size-8 items-center justify-center rounded-full border border-foreground/10 bg-background/85 text-foreground/75 transition-colors hover:text-[var(--c)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart
            className={`size-4 ${wishlisted ? "fill-[var(--c)] text-[var(--c)]" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Artwork stage with subtle --c2 aura & peeking googly eyes on hover */}
      <Link
        href={`/products/${product.slug}`}
        className="relative my-3 flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[20px] bg-[radial-gradient(circle_at_50%_60%,var(--c2)_0%,transparent_72%)] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Image
          src={imageSrc}
          alt={product.name}
          width={360}
          height={450}
          loading="lazy"
          className={`h-full w-full transition-transform duration-300 group-hover:scale-105 ${
            product.slug.startsWith("mvp-")
              ? "rounded-[18px] object-cover object-top"
              : "p-3 object-contain group-hover:-rotate-2"
          }`}
        />

        {/* Peeking googly eyes on hover inspired by video line-up */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 flex items-center gap-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 translate-x-2"
        >
          {[0, 1].map((eye) => (
            <span
              key={eye}
              className="inline-flex size-5 items-center justify-center rounded-full border border-foreground bg-[#fffdf9] shadow-xs"
            >
              <span className="size-2.5 rounded-full bg-foreground" />
            </span>
          ))}
        </span>
      </Link>

      {/* Info & Quick Add */}
      <div className="space-y-2.5">
        <div className="space-y-0.5">
          <p className="text-[11px] font-medium text-muted-foreground">
            {product.category?.name ?? "3D Print"} · {product.finish}
          </p>
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 text-sm font-bold leading-snug text-foreground hover:underline sm:text-base"
          >
            {product.name}
          </Link>
        </div>

        {/* Color swatch preview dots */}
        {product.variants.length > 0 ? (
          <div className="flex items-center gap-1.5" aria-label="Available colours">
            {product.variants.slice(0, 4).map((variant) => (
              <span
                key={variant.id}
                title={variant.name}
                style={{ backgroundColor: variant.color ?? "#17110e" }}
                className="size-3.5 rounded-full border border-foreground/20"
              />
            ))}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-1">
          <div>
            <p className="text-sm font-extrabold tracking-tight text-foreground sm:text-base">
              {formatInr(pricePaise)}
            </p>
            {product.compare_at_price_paise &&
            product.compare_at_price_paise > pricePaise ? (
              <p className="text-[11px] text-muted-foreground line-through">
                {formatInr(product.compare_at_price_paise)}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={stock <= 0}
            aria-label={`Add ${product.name} to cart`}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-foreground px-3.5 text-xs font-bold text-background transition-all group-hover:bg-[var(--c)] group-hover:text-[#fffdf9] active:scale-95 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span>{stock > 0 ? "Add" : "Sold out"}</span>
            {stock > 0 ? <Plus className="size-3.5" aria-hidden="true" /> : null}
          </button>
        </div>
      </div>
    </article>
  );
}
