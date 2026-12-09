import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Box, LogOut, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

async function AdminShell({ children }: { children: React.ReactNode }) {
  const auth = await requireAdmin("/admin");

  return (
    <div className="flex min-h-screen flex-col bg-muted/20">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="flex items-center gap-2 font-bold tracking-tight"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <span>THE 3D LAB Admin</span>
            </Link>

            <nav
              aria-label="Admin navigation"
              className="hidden items-center gap-4 text-sm font-medium text-muted-foreground md:flex"
            >
              <Link href="/admin" className="text-foreground">
                Dashboard
              </Link>
              <span className="text-muted-foreground/60">Products (Phase 5)</span>
              <span className="text-muted-foreground/60">Orders (Phase 5)</span>
              <span className="text-muted-foreground/60">Quotes (Phase 6)</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {auth.profile.email}
            </span>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "gap-1.5",
              )}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Storefront
            </Link>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="outline" size="sm" className="gap-1.5">
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-muted/20">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Box className="size-4 animate-spin" aria-hidden="true" />
            Verifying admin session...
          </div>
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
