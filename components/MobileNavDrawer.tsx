"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";
import { STORE_CONFIG } from "@/lib/store-config";

interface NavLinkItem {
  href: string;
  label: string;
}

interface MobileNavDrawerProps {
  links: readonly NavLinkItem[];
}

export function MobileNavDrawer({ links }: MobileNavDrawerProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {open ? (
          <X className="size-4" aria-hidden="true" />
        ) : (
          <Menu className="size-4" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-label="Mobile navigation"
          className="absolute top-[calc(100%+0.6rem)] right-3 left-3 z-50 rounded-[24px] border border-border bg-card p-4 shadow-xl"
        >
          <p className="font-serif-accent px-2 pb-2 text-sm italic text-muted-foreground">
            {STORE_CONFIG.tagline}
          </p>

          <form
            action="/products"
            method="get"
            onSubmit={() => setOpen(false)}
            className="mb-3 flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5"
          >
            <Search className="size-4 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              name="q"
              placeholder="Search 3D prints..."
              aria-label="Search 3D prints"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </form>

          <nav aria-label="Mobile links" className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              My Account
            </Link>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
