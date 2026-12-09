"use client";

import { useEffect, useRef, useState } from "react";
import { Layers, PenTool, Printer, Sparkles } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Design",
    description:
      "Every dragon joint, snap hinge, and figurine contour is calibrated in CAD for clean tolerances and smooth movement.",
    icon: PenTool,
    accent: "#ff5a1f",
  },
  {
    step: "02",
    title: "Slice",
    description:
      "Custom layer profiles (0.03 mm UV resin to 0.16 mm Silk PLA) dial in wall thickness, infill balance, and crisp overhangs.",
    icon: Layers,
    accent: "#2563eb",
  },
  {
    step: "03",
    title: "Print",
    description:
      "Printed fresh to order in small batches on tuned multi-material farm beds with dry-stored filaments.",
    icon: Printer,
    accent: "#16a34a",
  },
  {
    step: "04",
    title: "Finish",
    description:
      "Each print is inspected, washed/UV-cured or de-burred by hand, articulated, and cushion-packed across India.",
    icon: Sparkles,
    accent: "#9333ea",
  },
] as const;

export function HowItsMadeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="how-its-made-heading"
      className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl space-y-6"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="font-serif-accent text-lg italic text-primary">
            Layer by layer
          </p>
          <h2
            id="how-its-made-heading"
            className="font-marker text-3xl tracking-tight sm:text-4xl"
          >
            HOW IT&apos;S MADE
          </h2>
        </div>
        <p className="max-w-md text-sm text-muted-foreground">
          No dusty warehouse bins — your collectible goes from slicer to nozzle
          to protective parcel right here in our Indian studio.
        </p>
      </div>

      {/* Layered filament progress bar reveal */}
      <div className="relative h-2 overflow-hidden rounded-full bg-border">
        <div
          style={{ width: revealed ? "100%" : "18%" }}
          className="h-full rounded-full bg-[linear-gradient(90deg,#ff5a1f,#2563eb,#16a34a,#9333ea)] transition-all duration-700 ease-out"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              style={{
                transitionDelay: `${idx * 90}ms`,
              }}
              className={`relative overflow-hidden rounded-[24px] border border-foreground/10 bg-card p-5 shadow-xs transition-all duration-500 ${
                revealed
                  ? "translate-y-0 opacity-100"
                  : "translate-y-4 opacity-80"
              }`}
            >
              {/* Subtle decorative layer-line stripes */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5"
                style={{ backgroundColor: item.accent }}
              />
              <div className="mb-4 flex items-center justify-between">
                <span
                  style={{ backgroundColor: `${item.accent}18`, color: item.accent }}
                  className="inline-flex size-10 items-center justify-center rounded-2xl"
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-bold text-muted-foreground">
                  {item.step}
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
