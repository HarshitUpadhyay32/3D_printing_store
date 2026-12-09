import { Droplets, Flame, Layers, Shield, Sparkles } from "lucide-react";

const MATERIALS = [
  {
    name: "PLA & Silk PLA",
    badge: "Primary Finish",
    accent: "#ff5a1f",
    icon: Sparkles,
    summary:
      "Crisp matte PLA for everyday desk buddies plus glossy, metallic-sheen Silk PLA for dragons and statement gifts.",
    highlights: [
      "Widest colour range & vibrant silk lustre",
      "Ideal for articulated dragons, keychains & figurines",
      "Keep below 55°C (indoor display)",
    ],
  },
  {
    name: "PETG & TPU Flex",
    badge: "Functional & Flexible",
    accent: "#16a34a",
    icon: Shield,
    summary:
      "Impact-resistant PETG for controller stands and vases, paired with rubbery TPU 95A for squeezable rollers.",
    highlights: [
      "Higher heat & impact toughness than standard PLA",
      "Great for controller docks, risers & coasters",
      "TPU adds bendable grip for tactile accessories",
    ],
  },
  {
    name: "8K UV Resin",
    badge: "Ultra-High Detail",
    accent: "#4f46e5",
    icon: Droplets,
    summary:
      "Photopolymer prints cured at 0.03 mm layers for razor-sharp miniatures, busts, and painterly collector pieces.",
    highlights: [
      "Near-invisible layer lines & crisp armour detail",
      "Washed, UV-cured & matte-sealed in studio",
      "Best for tabletop & showcase busts (14+)",
    ],
  },
] as const;

export function MaterialGuideSection() {
  return (
    <section
      aria-labelledby="material-guide-heading"
      className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl space-y-6"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="font-serif-accent text-lg italic text-primary">
            Pick your filament &amp; resin
          </p>
          <h2
            id="material-guide-heading"
            className="font-marker text-3xl tracking-tight sm:text-4xl"
          >
            MATERIAL GUIDE
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Layers className="size-4 text-primary" aria-hidden="true" />
          <span>PLA · Silk PLA · PETG · TPU · UV Resin</span>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {MATERIALS.map((mat) => {
          const Icon = mat.icon;
          return (
            <div
              key={mat.name}
              className="flex flex-col justify-between rounded-[24px] border border-foreground/10 bg-card p-6 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{ backgroundColor: `${mat.accent}18`, color: mat.accent }}
                    className="inline-flex size-10 items-center justify-center rounded-2xl"
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-foreground/10 bg-muted px-3 py-1 text-[11px] font-bold">
                    {mat.badge}
                  </span>
                </div>

                <h3 className="text-xl font-bold tracking-tight">{mat.name}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {mat.summary}
                </p>
              </div>

              <ul className="mt-5 space-y-2 border-t border-border pt-4 text-xs font-medium text-foreground/85">
                {mat.highlights.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <Flame
                      className="mt-0.5 size-3.5 shrink-0"
                      style={{ color: mat.accent }}
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
