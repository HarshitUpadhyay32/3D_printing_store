import { Suspense } from "react";
import Link from "next/link";
import { Heart, LogOut, Package, ShieldCheck, UserCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AccountPageProps {
  searchParams: Promise<{ error?: string }>;
}

async function AccountContent({ searchParams }: AccountPageProps) {
  const [{ error }, auth] = await Promise.all([
    searchParams,
    requireUser("/account"),
  ]);

  return (
    <div className="space-y-6">
      {error === "forbidden" ? (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          Your account does not have admin privileges. Contact the store owner
          if you expected admin access.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Account</h1>
          <p className="text-sm text-muted-foreground">
            Manage your profile, wishlist, saved Indian shipping addresses, and
            orders.
          </p>
        </div>

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" className="gap-2 rounded-full">
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </Button>
        </form>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <UserCircle className="size-5 text-primary" aria-hidden="true" />
                Profile
              </CardTitle>
              <Badge
                variant={auth.profile?.role === "admin" ? "default" : "secondary"}
              >
                {auth.profile?.role ?? "customer"}
              </Badge>
            </div>
            <CardDescription>Synced with Supabase Auth</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Name: </span>
              <span className="font-medium">
                {auth.profile?.full_name ?? "Not set"}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Email: </span>
              <span className="font-medium">
                {auth.profile?.email ?? auth.user.email}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Phone: </span>
              <span className="font-medium">
                {auth.profile?.phone ?? "Not added"}
              </span>
            </div>

            {auth.profile?.role === "admin" ? (
              <div className="pt-3">
                <Link
                  href="/admin"
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "gap-2 rounded-full",
                  )}
                >
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Open Admin Dashboard
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="size-5 text-primary" aria-hidden="true" />
              Orders &amp; Quotes
            </CardTitle>
            <CardDescription>
              Order tracking and custom STL print requests
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            No orders yet. Storefront catalog and Razorpay checkout arrive in
            Phases 2 and 3.
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="size-5 text-primary" aria-hidden="true" />
              Saved Wishlist
            </CardTitle>
            <CardDescription>
              Favorite prints saved to your account
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your wishlist will appear here once catalog browsing is live in
            Phase 2.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AccountPage(props: AccountPageProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
            <div className="grid gap-6 md:grid-cols-3">
              <div className="h-48 animate-pulse rounded-[24px] border bg-card" />
              <div className="h-48 animate-pulse rounded-[24px] border bg-card" />
              <div className="h-48 animate-pulse rounded-[24px] border bg-card" />
            </div>
          </div>
        }
      >
        <AccountContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
