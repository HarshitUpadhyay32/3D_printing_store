import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";

export function MarqueeStrip() {
  const freeThreshold = formatInr(STORE_CONFIG.freeShippingThresholdPaise);
  const items = [
    "Printed to order",
    `Free shipping above ${freeThreshold}`,
    "UPI & Razorpay accepted",
    "Made in India",
    "PLA · Silk PLA · PETG · TPU · UV Resin",
  ];

  const row = items.map((text, idx) => (
    <span key={idx} className="inline-flex items-center gap-4 px-4">
      <span>{text}</span>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
    </span>
  ));

  return (
    <div
      aria-label="Store highlights"
      className="mx-auto mt-6 w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden rounded-full border border-foreground/10 bg-[#17110e] py-3 text-xs font-bold tracking-widest text-[#faf5ef] uppercase sm:text-sm"
    >
      <div className="animate-marquee flex w-max whitespace-nowrap">
        <div className="flex items-center">{row}</div>
        <div className="flex items-center" aria-hidden="true">
          {row}
        </div>
      </div>
    </div>
  );
}
