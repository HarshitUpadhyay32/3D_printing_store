"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import type { CatalogReview } from "@/lib/fallback-catalog";

interface ReviewsCarouselProps {
  reviews: CatalogReview[];
}

export function ReviewsCarousel({ reviews }: ReviewsCarouselProps) {
  const [startIndex, setStartIndex] = useState(0);
  if (reviews.length === 0) return null;

  const visibleReviews = [0, 1, 2]
    .map((offset) => reviews[(startIndex + offset) % reviews.length])
    .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx);

  function prev() {
    setStartIndex((i) => (i - 1 + reviews.length) % reviews.length);
  }

  function next() {
    setStartIndex((i) => (i + 1) % reviews.length);
  }

  return (
    <section
      aria-labelledby="reviews-carousel-heading"
      className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl space-y-6"
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-serif-accent text-lg italic text-primary">
            Verified desk setups across India
          </p>
          <h2
            id="reviews-carousel-heading"
            className="font-marker text-3xl tracking-tight sm:text-4xl"
          >
            MAKER REVIEWS
          </h2>
        </div>

        {reviews.length > 1 ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous review"
              className="inline-flex size-9 items-center justify-center rounded-full border border-foreground/15 bg-card hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next review"
              className="inline-flex size-9 items-center justify-center rounded-full border border-foreground/15 bg-card hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {visibleReviews.map((review) => (
          <article
            key={review.id}
            className="flex flex-col justify-between rounded-[24px] border border-foreground/10 bg-card p-5 shadow-xs"
          >
            <div className="space-y-3">
              <div
                className="flex items-center gap-1 text-primary"
                aria-label={`${review.rating} out of 5 stars`}
              >
                {Array.from({ length: 5 }).map((_, starIdx) => (
                  <Star
                    key={starIdx}
                    className={`size-4 ${
                      starIdx < review.rating ? "fill-primary" : "opacity-25"
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              {review.title ? (
                <h3 className="text-base font-bold leading-snug">
                  &ldquo;{review.title}&rdquo;
                </h3>
              ) : null}
              {review.body ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {review.body}
                </p>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
              <span className="font-semibold text-foreground">
                {review.author_name}
              </span>
              {review.product_slug && review.product_name ? (
                <Link
                  href={`/products/${review.product_slug}`}
                  className="truncate font-medium text-primary hover:underline"
                >
                  {review.product_name}
                </Link>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
