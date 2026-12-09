import { Suspense } from "react";
import Link from "next/link";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  UserCircle,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCatalogData } from "@/lib/catalog";
import { createServerSupabaseClient, hasSupabasePublicEnv } from "@/lib/db";
import { formatInr } from "@/lib/utils";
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

  let orders: Array<{
    id: string;
    order_number: string;
    status: string;
    total_paise: number;
    created_at: string;
  }> = [];
  let addresses: Array<{
    id: string;
    full_name: string;
    line1: string;
    city: string;
    state: string;
    postal_code: string;
  }> = [];
  let wishlistIds: string[] = [];

  if (hasSupabasePublicEnv()) {
    const supabase = await createServerSupabaseClient();
    const [orderRes, addrRes, wishRes] = await Promise.all([
      supabase
        .from("orders")
        .select("id, order_number, status, total_paise, created_at")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("addresses")
        .select("id, full_name, line1, city, state, postal_code")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("wishlist")
        .select("product_id")
        .eq("user_id", auth.user.id),
    ]);

    orders = orderRes.data ?? [];
    addresses = addrRes.data ?? [];
    wishlistIds = (wishRes.data ?? []).map((w) => w.product_id);
  }

  const catalog = wishlistIds.length > 0 ? await getCatalogData() : null;
  const wishlistProducts = catalog
    ? catalog.products.filter((p) => wishlistIds.includes(p.id))
    : [];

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
          <h1 className="font-marker text-3xl tracking-tight">MY ACCOUNT</h1>
          <p className="text-sm text-muted-foreground">
            Manage your profile, saved Indian addresses, wishlist, and orders.
          </p>
        </div>

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" className="gap-2 rounded-full">
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </Button>
        </form>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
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
              <MapPin className="size-5 text-primary" aria-hidden="true" />
              Saved Addresses
            </CardTitle>
            <CardDescription>Quick-fill addresses for checkout</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {addresses.length === 0 ? (
              <p className="text-muted-foreground">
                No saved addresses yet. Check &ldquo;Save this shipping address&rdquo;
                at checkout to store one.
              </p>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-xl border border-border bg-background/60 p-3 text-xs"
                >
                  <p className="font-bold">{addr.full_name}</p>
                  <p className="text-muted-foreground">
                    {addr.line1}, {addr.city}, {addr.state} - {addr.postal_code}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="size-5 text-primary" aria-hidden="true" />
              Order History
            </CardTitle>
            <CardDescription>
              Track status, invoice &amp; Shiprocket links
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {orders.length === 0 ? (
              <div className="space-y-2 text-muted-foreground">
                <p>You haven&apos;t placed an order yet.</p>
                <Link
                  href="/products"
                  className="inline-block text-xs font-bold text-primary hover:underline"
                >
                  Browse 3D Prints →
                </Link>
              </div>
            ) : (
              orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/order/${order.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 p-3 text-xs transition-colors hover:border-primary"
                >
                  <div>
                    <p className="font-bold">#{order.order_number}</p>
                    <p className="text-muted-foreground capitalize">
                      {order.status} ·{" "}
                      {new Date(order.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <span className="font-extrabold">
                    {formatInr(order.total_paise)}
                  </span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-foreground/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="size-5 text-primary" aria-hidden="true" />
              Saved Wishlist
            </CardTitle>
            <CardDescription>Favorite prints saved to your account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {wishlistProducts.length === 0 ? (
              <p className="text-muted-foreground">
                Tap the heart icon on any print in the shop to save it here.
              </p>
            ) : (
              wishlistProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-background/60 p-3 text-xs hover:border-primary"
                >
                  <span className="font-bold">{product.name}</span>
                  <span className="font-extrabold text-primary">
                    {formatInr(product.price_paise)}
                  </span>
                </Link>
              ))
            )}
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
            <div className="grid gap-6 md:grid-cols-2">
              <div className="h-48 animate-pulse rounded-[24px] border bg-card" />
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
