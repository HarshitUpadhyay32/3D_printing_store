import { Suspense } from "react";
import Link from "next/link";
import { Box } from "lucide-react";
import { CartBadgeLink } from "@/components/CartBadgeLink";
import { HeaderAccountNav } from "@/components/HeaderAccountNav";
import { MobileNavDrawer } from "@/components/MobileNavDrawer";
import { NavbarSearch } from "@/components/NavbarSearch";
import { STORE_CONFIG } from "@/lib/store-config";

const NAV_LINKS = [
  { href: "/products", label: "Shop", ready: true },
  { href: "/custom-print", label: "Custom Print", ready: false },
  { href: "/about", label: "About", ready: false },
  { href: "/contact", label: "Contact", ready: false },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-3 z-40 px-3 sm:px-6">
      <div className="relative mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 rounded-full border border-foreground/10 bg-card/90 px-3 shadow-[0_14px_34px_-16px_rgba(23,17,14,0.28)] backdrop-blur-md sm:px-4">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-full pr-1 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Box className="size-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-extrabold tracking-tight uppercase sm:text-base">
            {STORE_CONFIG.name}
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              prefetch={link.ready ? undefined : false}
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-foreground/75 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <NavbarSearch />
          <CartBadgeLink />
          <Suspense
            fallback={
              <span
                className="inline-block h-8 w-16 animate-pulse rounded-full bg-muted"
                aria-hidden="true"
              />
            }
          >
            <HeaderAccountNav />
          </Suspense>
          <MobileNavDrawer links={NAV_LINKS} />
        </div>
      </div>
    </header>
  );
}
