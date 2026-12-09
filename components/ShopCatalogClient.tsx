"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, UploadCloud, X } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import type { CatalogCategory, CatalogProduct } from "@/lib/fallback-catalog";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";

interface ShopCatalogClientProps {
  categories: CatalogCategory[];
  products: CatalogProduct[];
}

const PAGE_SIZE = 8;

const SORT_OPTIONS = [
  { value: "popular", label: "Most Popular" },
  { value: "newest", label: "Newest Drops" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
] as const;

const PRICE_BUCKETS = [
  { value: "", label: "All Prices" },
  { value: "60000", label: `Under ${formatInr(60000)}` },
  { value: "120000", label: `Under ${formatInr(120000)}` },
  { value: "200000", label: `Under ${formatInr(200000)}` },
] as const;

export function ShopCatalogClient({
  categories,
  products,
}: ShopCatalogClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const collectionParam = searchParams.get("collection") ?? "";
  const materialParam = searchParams.get("material") ?? "";
  const colorParam = searchParams.get("color") ?? "";
  const maxPriceParam = searchParams.get("maxPrice") ?? "";
  const inStockParam = searchParams.get("inStock") === "1";
  const sortParam = searchParams.get("sort") ?? "popular";
  const queryParam = searchParams.get("q") ?? "";
  const pageParam = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [searchInput, setSearchInput] = useState(queryParam);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  function updateParams(updates: Record<string, string | null>, resetPage = true) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (!val) {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    }
    if (resetPage) {
      next.delete("page");
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === queryParam) return;
    const timer = window.setTimeout(() => {
      updateParams({ q: trimmed || null });
    }, 280);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const availableColors = useMemo(() => {
    const seen = new Set<string>();
    for (const p of products) {
      for (const v of p.variants) {
        if (v.color) seen.add(v.color.toLowerCase());
      }
    }
    return Array.from(seen).slice(0, 10);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = queryParam.trim().toLowerCase();
    const maxPrice = maxPriceParam ? Number(maxPriceParam) : null;

    const list = products.filter((product) => {
      if (collectionParam && product.category?.slug !== collectionParam) {
        return false;
      }

      if (materialParam) {
        const matchesMain =
          product.material?.toLowerCase() === materialParam.toLowerCase();
        const matchesVariant = product.variants.some(
          (v) => v.material?.toLowerCase() === materialParam.toLowerCase(),
        );
        if (!matchesMain && !matchesVariant) return false;
      }

      if (colorParam) {
        const hasColor = product.variants.some(
          (v) => v.color?.toLowerCase() === colorParam.toLowerCase(),
        );
        if (!hasColor) return false;
      }

      const effectivePrice = product.variants[0]?.price_paise ?? product.price_paise;
      if (maxPrice !== null && effectivePrice > maxPrice) {
        return false;
      }

      if (inStockParam) {
        const totalStock =
          product.variants.length > 0
            ? product.variants.reduce((sum, v) => sum + v.stock, 0)
            : product.stock;
        if (totalStock <= 0) return false;
      }

      if (q) {
        const haystack =
          `${product.name} ${product.description} ${product.material ?? ""} ${product.category?.name ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortParam === "price_asc") {
      sorted.sort((a, b) => a.price_paise - b.price_paise);
    } else if (sortParam === "price_desc") {
      sorted.sort((a, b) => b.price_paise - a.price_paise);
    } else if (sortParam === "newest") {
      sorted.reverse();
    } else {
      sorted.sort(
        (a, b) =>
          Number(b.is_hero) * 2 +
          Number(b.is_featured) +
          b.review_count * 0.01 -
          (Number(a.is_hero) * 2 + Number(a.is_featured) + a.review_count * 0.01),
      );
    }

    return sorted;
  }, [
    products,
    collectionParam,
    materialParam,
    colorParam,
    maxPriceParam,
    inStockParam,
    sortParam,
    queryParam,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(pageParam, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const hasActiveFilters = Boolean(
    collectionParam ||
      materialParam ||
      colorParam ||
      maxPriceParam ||
      inStockParam ||
      queryParam,
  );

  function clearAllFilters() {
    setSearchInput("");
    router.replace(pathname, { scroll: false });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header & Search */}
      <div className="flex flex-col justify-between gap-4 rounded-[28px] border border-foreground/10 bg-card p-6 sm:flex-row sm:items-end sm:p-8">
        <div className="space-y-1">
          <p className="font-serif-accent text-lg italic text-primary">
            Printed fresh in {STORE_CONFIG.pickupCity}
          </p>
          <h1 className="font-marker text-3xl tracking-tight sm:text-5xl">
            SHOP ALL PRINTS
          </h1>
          <p className="text-sm text-muted-foreground">
            {filteredProducts.length} decorative collectibles, flexi dragons &amp;
            desk fidgets ready to ship across India.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[320px]">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search dragons, buddies, keychains..."
              aria-label="Search products"
              className="h-11 w-full rounded-full border border-foreground/15 bg-background pr-9 pl-10 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput("")}
                className="absolute right-3 rounded-full p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Collection pills */}
          <div
            role="group"
            aria-label="Filter by collection"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => updateParams({ collection: null })}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                !collectionParam
                  ? "bg-foreground text-background"
                  : "border border-foreground/15 bg-card text-foreground hover:bg-muted"
              }`}
            >
              All Collections
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  updateParams({
                    collection: collectionParam === cat.slug ? null : cat.slug,
                  })
                }
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  collectionParam === cat.slug
                    ? "bg-primary text-primary-foreground"
                    : "border border-foreground/15 bg-card text-foreground hover:bg-muted"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-foreground/15 bg-card px-3.5 text-xs font-bold hover:bg-muted"
            >
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>Filters</span>
            </button>

            <label htmlFor="catalog-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="catalog-sort"
              value={sortParam}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="h-9 rounded-full border border-foreground/15 bg-card px-3.5 text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Expandable filter drawer row */}
        {mobileFiltersOpen || hasActiveFilters ? (
          <div className="flex flex-wrap items-center gap-4 rounded-[22px] border border-foreground/10 bg-card p-4">
            {/* Material */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Material
              </span>
              <div className="flex flex-wrap gap-1.5">
                {STORE_CONFIG.materials.map((mat) => (
                  <button
                    key={mat}
                    type="button"
                    onClick={() =>
                      updateParams({
                        material: materialParam === mat ? null : mat,
                      })
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      materialParam === mat
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground hover:bg-secondary"
                    }`}
                  >
                    {mat}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Budget
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRICE_BUCKETS.map((bucket) => (
                  <button
                    key={bucket.label}
                    type="button"
                    onClick={() =>
                      updateParams({
                        maxPrice: bucket.value || null,
                      })
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      maxPriceParam === bucket.value
                        ? "bg-foreground text-background"
                        : "bg-muted text-foreground hover:bg-secondary"
                    }`}
                  >
                    {bucket.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Colour swatches */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Colour
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {availableColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Filter by colour ${hex}`}
                    onClick={() =>
                      updateParams({
                        color: colorParam.toLowerCase() === hex ? null : hex,
                      })
                    }
                    style={{ backgroundColor: hex }}
                    className={`size-6 rounded-full border transition-transform ${
                      colorParam.toLowerCase() === hex
                        ? "scale-110 ring-2 ring-foreground ring-offset-2"
                        : "border-foreground/25 hover:scale-105"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* In stock toggle */}
            <label className="flex cursor-pointer items-center gap-2 rounded-full border border-foreground/10 bg-background px-3.5 py-1.5 text-xs font-semibold">
              <input
                type="checkbox"
                checked={inStockParam}
                onChange={(e) =>
                  updateParams({ inStock: e.target.checked ? "1" : null })
                }
                className="accent-primary"
              />
              <span>In stock only</span>
            </label>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-destructive hover:bg-destructive/10"
              >
                <X className="size-3.5" aria-hidden="true" />
                Reset all
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Product Grid or Empty State */}
      {paginatedProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[28px] border border-dashed border-foreground/20 bg-card px-6 py-16 text-center">
          <h2 className="font-marker text-2xl">NO MATCHING PRINTS FOUND</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Try clearing some filters — or upload your own STL/OBJ/3MF file and
            our Bengaluru studio will print it custom for you.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={clearAllFilters}
              className="rounded-full border border-foreground/15 bg-background px-5 py-2.5 text-sm font-semibold hover:bg-muted"
            >
              Clear filters
            </button>
            <Link
              href="/custom-print"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground"
            >
              <UploadCloud className="size-4" aria-hidden="true" />
              Request a Custom Print
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {paginatedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <nav
          aria-label="Catalog pagination"
          className="flex items-center justify-center gap-2 pt-4"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() =>
              updateParams({ page: String(safePage - 1) }, false)
            }
            className="rounded-full border border-foreground/15 bg-card px-4 py-2 text-xs font-bold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-3 text-xs font-semibold text-muted-foreground">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() =>
              updateParams({ page: String(safePage + 1) }, false)
            }
            className="rounded-full border border-foreground/15 bg-card px-4 py-2 text-xs font-bold disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      ) : null}
    </div>
  );
}
