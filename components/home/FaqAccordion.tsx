"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "How long do shipping and print processing take across India?",
    a: "Most catalogue prints dispatch within 1–3 business days from Bengaluru via Shiprocket. Metro deliveries arrive in 2–4 days, and rest-of-India PIN codes take 4–7 days.",
  },
  {
    q: "How durable are PLA, Silk PLA, PETG, TPU, and UV Resin prints?",
    a: "PLA and Silk PLA are sturdy for indoor desk figures and keychains (avoid leaving them inside hot cars above 55°C). PETG handles higher heat and functional stands, TPU bends smoothly without cracking, and cured 8K UV Resin captures fine bust details.",
  },
  {
    q: "Can I request custom colours or personalised names?",
    a: "Yes! Personalised items like our Bungee Name Keychain support custom text, and our Custom Print service accepts .stl, .obj, and .3mf files up to 50 MB in your preferred filament or resin.",
  },
  {
    q: "Are articulated prints safe for young children?",
    a: "Our products are sold strictly as decorative collectibles, desk buddies, and adult fidget accessories (14+). They are not tested or certified as children's toys.",
  },
  {
    q: "What is your return and damaged-in-transit policy?",
    a: "If a print arrives damaged or misprinted, share an unboxing photo within 48 hours of delivery and we ship a free replacement or issue a full Razorpay refund. Customised orders are non-returnable unless damaged.",
  },
] as const;

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      aria-labelledby="faq-heading"
      className="mx-auto w-[calc(100%-1.5rem)] max-w-4xl space-y-6"
    >
      <div className="text-center">
        <p className="font-serif-accent text-lg italic text-primary">
          Quick answers before you order
        </p>
        <h2
          id="faq-heading"
          className="font-marker text-3xl tracking-tight sm:text-4xl"
        >
          FREQUENTLY ASKED
        </h2>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className="overflow-hidden rounded-[22px] border border-foreground/10 bg-card shadow-xs"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`size-4 shrink-0 text-primary transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen ? (
                <div className="border-t border-border/60 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
