"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Package,
  Printer,
  Truck,
  XCircle,
} from "lucide-react";
import type {
  Database,
  OrderAddressSnapshot,
  OrderStatus,
} from "@/lib/database.types";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";

type OrderRow = Database["public"]["Tables"]["orders"]["Row"];
type OrderItemRow = Database["public"]["Tables"]["order_items"]["Row"];

interface OrderStatusViewProps {
  order: OrderRow;
  items: OrderItemRow[];
  address: OrderAddressSnapshot | null;
}

const TIMELINE_STEPS: Array<{
  status: OrderStatus;
  label: string;
  icon: typeof Package;
}> = [
  { status: "pending", label: "Order Placed", icon: Clock },
  { status: "paid", label: "Payment Confirmed", icon: CheckCircle2 },
  { status: "printing", label: "3D Printing", icon: Printer },
  { status: "shipped", label: "Shipped", icon: Truck },
  { status: "delivered", label: "Delivered", icon: Package },
];

const STATUS_INDEX: Record<OrderStatus, number> = {
  pending: 0,
  paid: 1,
  printing: 2,
  shipped: 3,
  delivered: 4,
  cancelled: -1,
  refunded: -1,
};

export function OrderStatusView({
  order,
  items,
  address,
}: OrderStatusViewProps) {
  const currentStepIdx = STATUS_INDEX[order.status] ?? 0;
  const isTerminalCancelled =
    order.status === "cancelled" || order.status === "refunded";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <p className="font-serif-accent text-base italic text-primary">
            {STORE_CONFIG.name} Order Receipt
          </p>
          <h1 className="font-marker text-3xl tracking-tight sm:text-4xl">
            ORDER #{order.order_number}
          </h1>
          <p className="text-xs text-muted-foreground">
            Placed on{" "}
            {new Date(order.created_at).toLocaleDateString("en-IN", {
              dateStyle: "medium",
            })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-foreground/15 bg-card px-5 text-xs font-bold hover:bg-muted"
        >
          <Printer className="size-4" aria-hidden="true" />
          Download / Print Invoice (PDF)
        </button>
      </div>

      {/* Print-only header */}
      <div className="hidden border-b border-border pb-4 print:block">
        <p className="text-xl font-black">{STORE_CONFIG.name} — Tax Invoice</p>
        <p className="text-sm">Order #{order.order_number}</p>
      </div>

      {/* Status Timeline or Terminal Notice */}
      <section className="rounded-[26px] border border-foreground/10 bg-card p-6">
        {isTerminalCancelled ? (
          <div className="flex items-center gap-3 text-destructive">
            <XCircle className="size-6 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold uppercase">
                Order {order.status}
              </h2>
              <p className="text-xs text-muted-foreground">
                Contact {STORE_CONFIG.contact.email} if you have questions
                about your refund or order status.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {TIMELINE_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const completed = idx <= currentStepIdx;
                return (
                  <div
                    key={step.status}
                    className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center ${
                      completed
                        ? "border-primary/40 bg-primary/10 text-foreground"
                        : "border-border bg-background/50 text-muted-foreground"
                    }`}
                  >
                    <Icon
                      className={`size-5 ${completed ? "text-primary" : ""}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold">{step.label}</span>
                  </div>
                );
              })}
            </div>

            {order.status === "pending" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 print:hidden">
                <span>
                  Payment is still pending
                  {order.payment_failure_reason
                    ? ` (${order.payment_failure_reason})`
                    : ". If you already paid, confirmation arrives within seconds."}
                </span>
                <Link
                  href="/checkout"
                  className="rounded-full bg-foreground px-4 py-1.5 font-bold text-background"
                >
                  Retry Payment
                </Link>
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Tracking Banner */}
      {order.tracking_number ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-emerald-600/25 bg-emerald-500/10 p-5">
          <div>
            <p className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
              Shiprocket Tracking
            </p>
            <p className="font-mono text-base font-bold">
              {order.tracking_number}
              {order.shipping_provider ? ` (${order.shipping_provider})` : ""}
            </p>
          </div>
          {order.tracking_url ? (
            <a
              href={order.tracking_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-emerald-700 px-5 text-xs font-bold text-white"
            >
              <span>Track Package</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </section>
      ) : null}

      {/* Items & Totals */}
      <div className="grid gap-6 md:grid-cols-12">
        <section className="rounded-[26px] border border-foreground/10 bg-card p-6 md:col-span-7">
          <h2 className="mb-4 text-base font-bold">Items Ordered</h2>
          <ul className="divide-y divide-border text-sm">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-bold">{item.product_name}</p>
                  {item.variant_name ? (
                    <p className="text-xs text-muted-foreground">
                      {item.variant_name}
                    </p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {formatInr(item.price_at_purchase)} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold">
                  {formatInr(item.price_at_purchase * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatInr(order.subtotal_paise)}</span>
            </div>
            {order.discount_paise > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.coupon_code ?? "Coupon"})</span>
                <span>-{formatInr(order.discount_paise)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span>
                {order.shipping_paise === 0
                  ? "FREE"
                  : formatInr(order.shipping_paise)}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold">
              <span>Total</span>
              <span>{formatInr(order.total_paise)}</span>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-[26px] border border-foreground/10 bg-card p-6 md:col-span-5">
          <div>
            <h2 className="text-base font-bold">Shipping Address</h2>
            {address ? (
              <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                <p className="font-semibold text-foreground">
                  {address.full_name}
                </p>
                <p>{address.phone}</p>
                <p>{address.line1}</p>
                {address.line2 ? <p>{address.line2}</p> : null}
                <p>
                  {address.city}, {address.state} - {address.postal_code}
                </p>
              </div>
            ) : null}
          </div>

          {order.razorpay_payment_id ? (
            <div className="border-t border-border pt-4 text-xs">
              <p className="font-bold text-muted-foreground uppercase">
                Payment Reference
              </p>
              <p className="mt-1 font-mono text-foreground">
                {order.razorpay_payment_id}
              </p>
            </div>
          ) : null}

          {order.notes ? (
            <div className="border-t border-border pt-4 text-xs">
              <p className="font-bold text-muted-foreground uppercase">
                Order Notes
              </p>
              <p className="mt-1 text-muted-foreground">{order.notes}</p>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
