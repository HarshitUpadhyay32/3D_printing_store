import crypto from "node:crypto";
import { createAdminSupabaseClient } from "@/lib/db";
import {
  sendOrderConfirmationEmail,
  sendOwnerNewOrderAlertEmail,
} from "@/lib/email";

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `3DL-${y}${m}${d}-${suffix}`;
}

export function generateGuestOrderToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Idempotently marks an order paid, decrements stock via Postgres RPC,
 * and dispatches confirmation + owner alert emails exactly once.
 */
export async function finalizeOrderPaymentAndNotify(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
}): Promise<{
  orderId: string;
  orderNumber: string;
  guestToken: string | null;
  alreadyProcessed: boolean;
}> {
  const admin = createAdminSupabaseClient();

  const { data: rpcRows, error: rpcError } = await admin.rpc(
    "mark_order_paid_and_decrement_stock",
    {
      p_razorpay_order_id: params.razorpayOrderId,
      p_razorpay_payment_id: params.razorpayPaymentId,
    },
  );

  if (rpcError || !rpcRows || rpcRows.length === 0) {
    throw new Error(
      rpcError?.message ?? "Failed to finalize paid order in database",
    );
  }

  const { order_id: orderId, already_processed: alreadyProcessed } =
    rpcRows[0];

  // Atomically claim the email dispatch slot so verify + webhook races never duplicate emails
  const { data: claimedOrder } = await admin
    .from("orders")
    .update({ confirmation_email_sent_at: new Date().toISOString() })
    .eq("id", orderId)
    .is("confirmation_email_sent_at", null)
    .select("*")
    .maybeSingle();

  if (claimedOrder) {
    const { data: items } = await admin
      .from("order_items")
      .select("*")
      .eq("order_id", orderId);

    const orderItems = items ?? [];
    await Promise.allSettled([
      sendOrderConfirmationEmail({ order: claimedOrder, items: orderItems }),
      sendOwnerNewOrderAlertEmail({ order: claimedOrder, items: orderItems }),
    ]);

    return {
      orderId,
      orderNumber: claimedOrder.order_number,
      guestToken: claimedOrder.guest_token,
      alreadyProcessed,
    };
  }

  const { data: existingOrder } = await admin
    .from("orders")
    .select("order_number, guest_token")
    .eq("id", orderId)
    .single();

  return {
    orderId,
    orderNumber: existingOrder?.order_number ?? orderId,
    guestToken: existingOrder?.guest_token ?? null,
    alreadyProcessed,
  };
}
