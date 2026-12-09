import Link from "next/link";
import { ArrowRight, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { STORE_CONFIG } from "@/lib/store-config";
import { cn, formatInr } from "@/lib/utils";

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
      <section
        style={
          {
            "--c": STORE_CONFIG.theme.defaultAccent,
            "--bg": STORE_CONFIG.theme.surface,
            "--c2": "#ffd9c9",
          } as React.CSSProperties
        }
        className="relative overflow-hidden rounded-[28px] border border-foreground/10 bg-[radial-gradient(circle_at_78%_30%,var(--c2)_0%,transparent_55%),var(--card)] p-7 shadow-[0_24px_60px_-32px_rgba(23,17,14,0.28)] sm:p-12"
      >
        <div className="max-w-2xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1.5 rounded-full px-3 py-1 text-xs">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Phase 1 Foundation Complete
            </Badge>
            <span className="font-serif-accent text-base italic text-muted-foreground">
              {STORE_CONFIG.tagline}
            </span>
          </div>

          <h1 className="font-marker text-4xl leading-[0.98] tracking-tight text-foreground sm:text-6xl">
            {STORE_CONFIG.name}
          </h1>

          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            Precision 3D printed desk gear, planters, and collectibles made to
            order in {STORE_CONFIG.pickupCity}, India. Built on PLA, PETG, and
            Resin with UPI checkout and free Pan-India delivery above{" "}
            {formatInr(STORE_CONFIG.freeShippingThresholdPaise)}.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 gap-2 rounded-full px-6 font-semibold",
              )}
            >
              Sign in or Create Account
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/account"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 rounded-full px-5 font-semibold",
              )}
            >
              Customer Account
            </Link>
            <Link
              href="/admin"
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "h-11 rounded-full px-5 font-semibold",
              )}
            >
              Admin Dashboard
            </Link>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="phase-status-heading"
        className="grid gap-5 md:grid-cols-3"
      >
        <h2 id="phase-status-heading" className="sr-only">
          Foundation Highlights
        </h2>

        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <Layers className="mb-1 size-5 text-primary" aria-hidden="true" />
            <CardTitle>12-Table Schema + Seed</CardTitle>
            <CardDescription>
              Postgres migrations with Row Level Security across all 12 tables
              including wishlist and newsletter subscribers, plus 3 categories and
              12 sample products.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Ready under <code>supabase/migrations/</code> &amp;{" "}
            <code>supabase/seed.sql</code>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <ShieldCheck
              className="mb-1 size-5 text-primary"
              aria-hidden="true"
            />
            <CardTitle>Auth, RLS &amp; Admin Guard</CardTitle>
            <CardDescription>
              Google OAuth, Email OTP, and Password auth paired with{" "}
              <code>/admin</code> middleware, server role verification, and
              hardened security headers.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Role elevation blocked by Postgres trigger.
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <Sparkles className="mb-1 size-5 text-primary" aria-hidden="true" />
            <CardTitle>Next: Phase 2 Storefront</CardTitle>
            <CardDescription>
              Hero brush-swipe animation with cursor-tracking googly eyes, full
              catalog filters, product detail pages, and interactive cart
              drawer.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Awaiting Phase 1 sign-off to begin Phase 2.
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
