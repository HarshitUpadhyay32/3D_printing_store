import crypto from "node:crypto";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OrderStatusView } from "@/components/OrderStatusView";
import { getCurrentUser } from "@/lib/auth";
import type { OrderAddressSnapshot } from "@/lib/database.types";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";

interface OrderPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}

function tokensMatch(expected: string | null, provided: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function parseSnapshot(raw: unknown): OrderAddressSnapshot | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.full_name !== "string" || typeof r.line1 !== "string") {
    return null;
  }
  return {
    full_name: r.full_name,
    phone: typeof r.phone === "string" ? r.phone : "",
    email: typeof r.email === "string" ? r.email : "",
    line1: r.line1,
    line2: typeof r.line2 === "string" ? r.line2 : null,
    city: typeof r.city === "string" ? r.city : "",
    state: typeof r.state === "string" ? r.state : "",
    postal_code: typeof r.postal_code === "string" ? r.postal_code : "",
    country: typeof r.country === "string" ? r.country : "IN",
  };
}

async function OrderPageContent({ params, searchParams }: OrderPageProps) {
  if (!hasSupabaseServiceEnv()) {
    notFound();
  }

  const [{ id }, query, auth] = await Promise.all([
    params,
    searchParams,
    getCurrentUser(),
  ]);

  const admin = createAdminSupabaseClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const isOwner = Boolean(auth && order.user_id === auth.user.id);
  const isAdmin = auth?.profile?.role === "admin";
  const hasGuestAccess = tokensMatch(order.guest_token, query.token);

  if (!isOwner && !isAdmin && !hasGuestAccess) {
    notFound();
  }

  const { data: items } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", order.id);

  return (
    <OrderStatusView
      order={order}
      items={items ?? []}
      address={parseSnapshot(order.address_snapshot)}
    />
  );
}

export default function OrderPage(props: OrderPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
          <div className="h-12 w-56 animate-pulse rounded-lg bg-muted" />
          <div className="h-44 animate-pulse rounded-[26px] bg-muted" />
          <div className="h-64 animate-pulse rounded-[26px] bg-muted" />
        </div>
      }
    >
      <OrderPageContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
