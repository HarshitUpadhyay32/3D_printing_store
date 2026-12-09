"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { CatalogProduct } from "@/lib/fallback-catalog";
import { formatInr } from "@/lib/utils";
import { useCartStore } from "@/store/cart";

interface HeroProps {
  products: CatalogProduct[];
}

const SPLATTERS = [
  { top: "18%", left: "16%", size: 12, delay: "320ms", filled: true },
  { top: "24%", left: "82%", size: 18, delay: "390ms", filled: true },
  { top: "68%", left: "14%", size: 16, delay: "440ms", filled: true },
  { top: "74%", left: "78%", size: 11, delay: "480ms", filled: true },
  { top: "36%", left: "11%", size: 22, delay: "520ms", filled: false },
  { top: "30%", left: "87%", size: 14, delay: "560ms", filled: false },
  { top: "62%", left: "86%", size: 20, delay: "600ms", filled: true },
] as const;

function getDisplayWord(name: string): string {
  const cleaned = name.replace(/\s*\(MVP\)\s*/gi, "").trim();
  const words = cleaned.split(/\s+/);
  if (words.length >= 2 && words[0].length <= 6 && words[1].length <= 8) {
    return `${words[0]} ${words[1]}`.toUpperCase();
  }
  return (words[0] ?? cleaned).toUpperCase();
}

export function Hero({ products }: HeroProps) {
  const heroItems = products.length > 0 ? products : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [replayCount, setReplayCount] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [isFinePointer, setIsFinePointer] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const addItem = useCartStore((state) => state.addItem);

  const activeProduct = heroItems[activeIndex] ?? heroItems[0];

  useEffect(() => {
    const fineQuery = window.matchMedia("(pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateMode = () => {
      setIsFinePointer(fineQuery.matches && !motionQuery.matches);
    };
    updateMode();

    fineQuery.addEventListener("change", updateMode);
    motionQuery.addEventListener("change", updateMode);
    return () => {
      fineQuery.removeEventListener("change", updateMode);
      motionQuery.removeEventListener("change", updateMode);
    };
  }, []);

  useEffect(() => {
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(false);
      }, 150);
    }, 3600);

    return () => {
      window.clearInterval(interval);
      if (blinkTimeout !== undefined) {
        window.clearTimeout(blinkTimeout);
      }
    };
  }, []);

  if (!activeProduct) {
    return null;
  }

  const defaultVariant = activeProduct.variants[0] ?? null;
  const displayPrice =
    defaultVariant?.price_paise ?? activeProduct.price_paise;
  const displayStock = defaultVariant?.stock ?? activeProduct.stock;
  const displayWord = getDisplayWord(activeProduct.name);
  const heroImage =
    activeProduct.hero_image_url ??
    activeProduct.images[0] ??
    "/images/products/metro-articulated-dragon.webp";

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!isFinePointer || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({
      x: Math.max(-1, Math.min(1, normX)),
      y: Math.max(-1, Math.min(1, normY)),
    });
  }

  function handlePointerLeave() {
    setPointerOffset({ x: 0, y: 0 });
  }

  function selectProduct(nextIndex: number) {
    const safeIndex = (nextIndex + heroItems.length) % heroItems.length;
    setActiveIndex(safeIndex);
    setReplayCount((c) => c + 1);
  }

  function handleAddToCart() {
    addItem({
      productId: activeProduct.id,
      variantId: defaultVariant?.id ?? null,
      slug: activeProduct.slug,
      name: activeProduct.name,
      variantName: defaultVariant?.name ?? activeProduct.material,
      imageUrl: heroImage,
      unitPricePaise: displayPrice,
      quantity: 1,
      maxStock: Math.max(1, displayStock),
    });
  }

  const pupilX = isFinePointer ? pointerOffset.x * 5 : 0;
  const pupilY = isFinePointer ? pointerOffset.y * 4.5 : 0;
  const productRotateY = isFinePointer ? pointerOffset.x * 11 : 0;
  const productRotateX = isFinePointer ? -pointerOffset.y * 9 : 0;
  const titleShiftX = isFinePointer ? -pointerOffset.x * 22 : 0;
  const titleShiftY = isFinePointer ? -pointerOffset.y * 14 : 0;

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Featured 3D Print Showcase"
      style={
        {
          "--c": activeProduct.hero_theme.c,
          "--bg": activeProduct.hero_theme.bg,
          "--c2": activeProduct.hero_theme.c2,
        } as React.CSSProperties
      }
      className="relative mx-auto mt-3 w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden rounded-[28px] border border-foreground/10 bg-[radial-gradient(circle_at_50%_46%,var(--c2)_0%,var(--bg)_68%)] px-4 pt-6 pb-7 shadow-[0_30px_70px_-36px_rgba(23,17,14,0.34)] transition-colors duration-500 sm:px-8 sm:pt-8 sm:pb-9"
    >
      {/* Hidden SVG filter for rough paint-brush stroke displacement */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="hero-brush-rough">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.032"
              numOctaves="3"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="24"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Top micro bar + Replay control */}
      <div className="relative z-20 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-foreground/10 bg-card/85 px-3 py-1 text-[11px] font-bold tracking-wide uppercase backdrop-blur-xs">
          <Sparkles className="size-3.5 text-[var(--c)]" aria-hidden="true" />
          {activeProduct.category?.name ?? "Featured Drop"}
        </span>

        <button
          type="button"
          onClick={() => setReplayCount((c) => c + 1)}
          aria-label="Replay hero intro animation"
          className="inline-flex items-center gap-1.5 rounded-full border border-foreground/12 bg-card/85 px-3 py-1 text-xs font-semibold text-foreground/80 backdrop-blur-xs transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          <span>Replay</span>
        </button>
      </div>

      {/* Main animated stage (re-keyed on product change or replay) */}
      <div
        key={`${activeProduct.id}-${replayCount}`}
        className="relative flex min-h-[340px] flex-col items-center justify-center py-6 sm:min-h-[430px] sm:py-8"
      >
        {/* Brush stroke paint swipe */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 animate-hero-brush"
        >
          <svg
            viewBox="0 0 1000 260"
            className="mx-auto h-36 w-[110%] max-w-none sm:h-56"
            preserveAspectRatio="none"
          >
            <path
              d="M30 148 C180 86, 360 172, 540 120 C720 68, 860 145, 975 102 L960 194 C780 225, 590 164, 410 206 C240 245, 110 185, 22 214 Z"
              fill="var(--c)"
              opacity="0.92"
              filter="url(#hero-brush-rough)"
            />
          </svg>
        </div>

        {/* Paint splatter dots & floating outline shapes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {SPLATTERS.map((dot, idx) => (
            <span
              key={idx}
              style={{
                top: dot.top,
                left: dot.left,
                width: `${dot.size}px`,
                height: `${dot.size}px`,
                animationDelay: dot.delay,
              }}
              className={
                dot.filled
                  ? "animate-hero-splatter absolute rounded-full bg-[var(--c)] shadow-xs"
                  : "animate-hero-shape absolute rounded-full border-2 border-[var(--c)]/75"
              }
            />
          ))}
          <svg
            viewBox="0 0 40 40"
            className="animate-hero-shape absolute top-[20%] right-[22%] size-6 text-foreground/45"
          >
            <polygon
              points="20,4 36,34 4,34"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
          <svg
            viewBox="0 0 40 40"
            style={{ animationDelay: "400ms" }}
            className="animate-hero-shape absolute bottom-[24%] left-[23%] size-5 text-[var(--c)]"
          >
            <path
              d="M20 2 L24 16 L38 20 L24 24 L20 38 L16 24 L2 20 L16 16 Z"
              fill="currentColor"
            />
          </svg>
        </div>

        {/* Giant brush-style product name behind product */}
        <h1
          style={{
            transform: `translate3d(${titleShiftX}px, ${titleShiftY}px, 0)`,
          }}
          className="font-marker pointer-events-none relative z-10 text-center text-[clamp(2.9rem,12.5vw,9.2rem)] leading-[0.88] tracking-tight text-foreground transition-transform duration-150 ease-out select-none"
        >
          {displayWord.split("").map((char, idx) => (
            <span
              key={`${char}-${idx}`}
              style={{ animationDelay: `${160 + idx * 45}ms` }}
              className="animate-hero-letter inline-block"
            >
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </h1>

        {/* Product drop-in + tilt + cursor-tracking googly eyes */}
        <div className="animate-hero-drop relative z-20 -mt-12 sm:-mt-24">
          <div
            style={{
              transform: isFinePointer
                ? `perspective(900px) rotateX(${productRotateX}deg) rotateY(${productRotateY}deg)`
                : undefined,
            }}
            className={
              isFinePointer
                ? "relative transition-transform duration-150 ease-out"
                : "animate-hero-float relative"
            }
          >
            <Link
              href={`/products/${activeProduct.slug}`}
              aria-label={`View ${activeProduct.name}`}
              className="block overflow-hidden rounded-[26px] border-[3px] border-foreground bg-[#17110e] shadow-[0_28px_50px_-14px_rgba(23,17,14,0.45)] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Image
                src={heroImage}
                alt={activeProduct.name}
                width={420}
                height={525}
                priority
                className="h-60 w-48 object-cover object-top sm:h-76 sm:w-60"
              />
            </Link>

            {/* Playful cursor-tracking googly eyes peeking from side edge with timer blink */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[26%] -right-6 flex items-center gap-1.5 sm:-right-7"
            >
              {[0, 1].map((eyeIdx) => (
                <span
                  key={eyeIdx}
                  style={{
                    transform: isBlinking ? "scaleY(0.1)" : "scaleY(1)",
                  }}
                  className="relative inline-flex size-7 items-center justify-center rounded-full border-2 border-foreground bg-[#fffdf9] shadow-sm transition-transform duration-100 sm:size-8"
                >
                  <span
                    style={{
                      transform: `translate3d(${pupilX}px, ${pupilY}px, 0)`,
                    }}
                    className="size-3.5 rounded-full bg-foreground transition-transform duration-75 sm:size-4"
                  >
                    <span className="mt-0.5 ml-0.5 block size-1 rounded-full bg-white" />
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Left / Right carousel controls */}
        {heroItems.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => selectProduct(activeIndex - 1)}
              aria-label="Previous hero product"
              className="absolute top-1/2 left-0 z-30 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-foreground/15 bg-card/85 text-foreground shadow-sm backdrop-blur-xs transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:left-2"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => selectProduct(activeIndex + 1)}
              aria-label="Next hero product"
              className="absolute top-1/2 right-0 z-30 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-foreground/15 bg-card/85 text-foreground shadow-sm backdrop-blur-xs transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:right-2"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      {/* Bottom info bar + Price & Add to Cart (stacks cleanly on mobile, hides description on mobile) */}
      <div className="relative z-20 mt-2 flex flex-col gap-4 border-t border-foreground/10 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-md space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/products/${activeProduct.slug}`}
              className="text-lg font-bold tracking-tight text-foreground hover:underline sm:text-xl"
            >
              {activeProduct.name}
            </Link>
            <span className="rounded-full bg-foreground/8 px-2.5 py-0.5 text-[11px] font-semibold text-foreground/80">
              {activeProduct.material ?? "PLA"} · {activeProduct.finish}
            </span>
          </div>

          <p className="hidden text-sm leading-relaxed text-muted-foreground sm:block">
            {activeProduct.description}
          </p>
        </div>

        {/* Pagination dots */}
        {heroItems.length > 1 ? (
          <div
            role="tablist"
            aria-label="Hero product selector"
            className="flex items-center justify-center gap-1.5"
          >
            {heroItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Show ${item.name}`}
                onClick={() => selectProduct(idx)}
                className={`h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  idx === activeIndex
                    ? "w-7 bg-[var(--c)]"
                    : "w-2 bg-foreground/20 hover:bg-foreground/40"
                }`}
              />
            ))}
          </div>
        ) : null}

        {/* Price + Add to Cart CTA (stacked on mobile, inline pill on desktop) */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="flex items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0">
            <span className="text-xl font-extrabold tracking-tight text-foreground">
              {formatInr(displayPrice)}
            </span>
            {activeProduct.compare_at_price_paise &&
            activeProduct.compare_at_price_paise > displayPrice ? (
              <span className="text-xs text-muted-foreground line-through">
                {formatInr(activeProduct.compare_at_price_paise)}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={displayStock <= 0}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--c)] px-6 text-sm font-bold text-[#fffdf9] shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-auto"
          >
            <span>{displayStock > 0 ? "Add to Cart" : "Out of Stock"}</span>
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-white/20">
              <Plus className="size-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
