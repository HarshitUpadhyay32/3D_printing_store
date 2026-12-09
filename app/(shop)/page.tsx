import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { CustomPrintBanner } from "@/components/home/CustomPrintBanner";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { Hero } from "@/components/home/Hero";
import { HowItsMadeSection } from "@/components/home/HowItsMadeSection";
import { MarqueeStrip } from "@/components/home/MarqueeStrip";
import { MaterialGuideSection } from "@/components/home/MaterialGuideSection";
import { NewsletterSection } from "@/components/home/NewsletterSection";
import { ReviewsCarousel } from "@/components/home/ReviewsCarousel";
import { getCatalogData } from "@/lib/catalog";

async function HomeStorefrontContent() {
  const { products, reviews } = await getCatalogData();

  const mvpProducts = products.filter((p) => p.slug.startsWith("mvp-"));
  const heroList =
    mvpProducts.length > 0
      ? mvpProducts
      : products.filter((p) => p.is_hero);

  const lineUpProducts =
    mvpProducts.length > 0
      ? mvpProducts
      : products.filter((p) => p.is_featured).slice(0, 6);

  return (
    <div className="flex flex-col gap-14 pb-6 sm:gap-20">
      <Hero products={heroList} />

      <MarqueeStrip />

      {/* The Line-Up: MVP Collector Figures */}
      <section
        aria-labelledby="featured-lineup-heading"
        className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-serif-accent text-lg italic text-primary">
              8K UV Resin &amp; Studio Diorama Prototypes
            </p>
            <h2
              id="featured-lineup-heading"
              className="font-marker text-3xl tracking-tight sm:text-4xl"
            >
              THE LINE-UP
            </h2>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-card px-4 py-2 text-xs font-bold transition-colors hover:bg-muted"
          >
            <span>Browse all {products.length} prints</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
          {lineUpProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <HowItsMadeSection />

      <CustomPrintBanner />

      <MaterialGuideSection />

      <ReviewsCarousel reviews={reviews} />

      <FaqAccordion />

      <NewsletterSection />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
          <div className="h-[480px] animate-pulse rounded-[28px] bg-muted" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-[24px] bg-muted"
              />
            ))}
          </div>
        </div>
      }
    >
      <HomeStorefrontContent />
    </Suspense>
  );
}
