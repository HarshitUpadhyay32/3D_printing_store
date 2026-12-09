import Image from "next/image";
import { STORE_CONFIG } from "@/lib/store-config";

const REELS = [
  {
    src: "/images/reels/reel-1.webp",
    alt: "28cm Articulated Winged Dragon Silk PLA print timelapse",
    href: STORE_CONFIG.contact.instagramUrl,
  },
  {
    src: "/images/reels/reel-2.webp",
    alt: "Hazy Cloud Desk Buddy matte finish batch",
    href: STORE_CONFIG.contact.instagramUrl,
  },
  {
    src: "/images/reels/reel-3.webp",
    alt: "8K UV Resin wash and cure studio finishing",
    href: STORE_CONFIG.contact.instagramUrl,
  },
  {
    src: "/images/reels/reel-4.webp",
    alt: "Custom Bungee name keychains multi-colour print",
    href: STORE_CONFIG.contact.instagramUrl,
  },
] as const;

export function ReelsStrip() {
  return (
    <section
      aria-labelledby="reels-strip-heading"
      className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-serif-accent text-lg italic text-primary">
            Fresh off the print bed
          </p>
          <h2
            id="reels-strip-heading"
            className="font-marker text-3xl tracking-tight sm:text-4xl"
          >
            STUDIO REELS
          </h2>
        </div>

        <a
          href={STORE_CONFIG.contact.instagramUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-foreground/15 bg-card px-4 py-2 text-xs font-bold transition-colors hover:bg-muted"
        >
          Follow {STORE_CONFIG.contact.instagramHandle}
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-4">
        {REELS.map((reel) => (
          <a
            key={reel.src}
            href={reel.href}
            target="_blank"
            rel="noreferrer"
            className="group overflow-hidden rounded-[24px] border border-foreground/10 bg-card shadow-xs transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Image
              src={reel.src}
              alt={reel.alt}
              width={600}
              height={800}
              loading="lazy"
              className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </a>
        ))}
      </div>
    </section>
  );
}
