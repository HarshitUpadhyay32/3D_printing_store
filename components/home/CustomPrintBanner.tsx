import Link from "next/link";
import { ArrowRight, UploadCloud } from "lucide-react";

export function CustomPrintBanner() {
  return (
    <section
      aria-labelledby="custom-print-banner-heading"
      className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden rounded-[28px] border border-foreground/10 bg-[linear-gradient(135deg,#ff5a1f_0%,#ff7a3d_55%,#f97316_100%)] p-7 text-[#fffdf9] shadow-[0_24px_55px_-30px_rgba(255,90,31,0.75)] sm:p-10"
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-xl space-y-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/15 px-3 py-1 text-xs font-bold tracking-wide uppercase">
            <UploadCloud className="size-3.5" aria-hidden="true" />
            Custom 3D Print Service
          </span>
          <h2
            id="custom-print-banner-heading"
            className="font-marker text-3xl leading-tight sm:text-4xl"
          >
            Got your own design? Upload an STL, get a quote
          </h2>
          <p className="text-sm leading-relaxed text-[#fffdf9]/90 sm:text-base">
            Supports <code>.stl</code>, <code>.obj</code>, and <code>.3mf</code>{" "}
            up to 50 MB. Pick PLA, Silk PLA, PETG, TPU, or 8K UV Resin and get
            studio pricing delivered across India.
          </p>
        </div>

        <Link
          href="/custom-print"
          prefetch={false}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#17110e] px-7 text-sm font-bold text-[#fffdf9] shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white/60"
        >
          <span>Request a Custom Quote</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
