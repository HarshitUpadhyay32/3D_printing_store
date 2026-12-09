import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";

const shopLinks = [
  { href: "/products", label: "Shop All Prints", ready: true },
  { href: "/custom-print", label: "Custom STL Quote", ready: false },
  { href: "/about", label: "About Us", ready: false },
  { href: "/faq", label: "FAQ", ready: false },
] as const;

const policyLinks = [
  { href: "/shipping-policy", label: "Shipping Policy" },
  { href: "/refund-policy", label: "Returns & Refunds" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/contact", label: "Contact" },
] as const;

const paymentMethods = ["UPI", "Razorpay", "Cards", "Netbanking"] as const;

export function SiteFooter() {
  return (
    <footer className="mt-16 overflow-hidden rounded-t-[28px] bg-[#17110e] text-[#faf5ef]">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-6 sm:px-6 sm:pt-16">
        <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <p className="font-serif-accent text-xl text-[#ff5a1f] italic">
              {STORE_CONFIG.tagline}
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Fresh drops, printed in India.
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-[#faf5ef]/70">
              Made to order from {STORE_CONFIG.pickupCity} in PLA, PETG, and
              Resin. Free shipping on orders above{" "}
              {formatInr(STORE_CONFIG.freeShippingThresholdPaise)}.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {paymentMethods.map((method) => (
                <span
                  key={method}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#faf5ef]/85"
                >
                  {method}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div className="space-y-3">
              <h3 className="text-xs font-bold tracking-widest text-[#faf5ef]/50 uppercase">
                Studio
              </h3>
              <ul className="space-y-2 text-sm">
                {shopLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      prefetch={link.ready ? undefined : false}
                      className="text-[#faf5ef]/80 transition-colors hover:text-[#ff5a1f]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold tracking-widest text-[#faf5ef]/50 uppercase">
                Policies
              </h3>
              <ul className="space-y-2 text-sm">
                {policyLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className="text-[#faf5ef]/80 transition-colors hover:text-[#ff5a1f]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 space-y-3 sm:col-span-1">
              <h3 className="text-xs font-bold tracking-widest text-[#faf5ef]/50 uppercase">
                Connect
              </h3>
              <ul className="space-y-2.5 text-sm text-[#faf5ef]/80">
                <li>
                  <a
                    href={`mailto:${STORE_CONFIG.contact.email}`}
                    className="inline-flex items-center gap-2 transition-colors hover:text-[#ff5a1f]"
                  >
                    <Mail className="size-4" aria-hidden="true" />
                    <span>{STORE_CONFIG.contact.email}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={STORE_CONFIG.contact.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-[#ff5a1f]"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    <span>{STORE_CONFIG.contact.whatsappNumber}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={STORE_CONFIG.contact.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-[#ff5a1f]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4"
                      aria-hidden="true"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                    <span>{STORE_CONFIG.contact.instagramHandle}</span>
                  </a>
                </li>
              </ul>
              <p className="pt-2 text-xs text-[#faf5ef]/50">
                Pickup hub: {STORE_CONFIG.pickupCity}, India ·{" "}
                {STORE_CONFIG.gstIncluded
                  ? "Prices inclusive of GST"
                  : "GST calculated at checkout"}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 text-center select-none" aria-hidden="true">
          <p className="font-marker text-[clamp(3.2rem,14vw,9.5rem)] leading-[0.86] tracking-tight text-[#ff5a1f]">
            {STORE_CONFIG.name}
          </p>
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-[#faf5ef]/55 sm:flex-row">
          <p>
            © 2026 {STORE_CONFIG.name}. Hand-finished 3D prints made in India.
          </p>
          <p>Built for UPI, Cards &amp; Pan-India Shiprocket Delivery</p>
        </div>
      </div>
    </footer>
  );
}
