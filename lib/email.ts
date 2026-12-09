import { Resend } from "resend";
import type { Database, OrderAddressSnapshot } from "@/lib/database.types";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";

type OrderRow = Database["public"]["Tables"]["orders"]["Row"];
type OrderItemRow = Database["public"]["Tables"]["order_items"]["Row"];

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function getFromEmail(): string {
  return (
    process.env.RESEND_FROM_EMAIL ??
    `${STORE_CONFIG.name} <onboarding@resend.dev>`
  );
}

function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseAddressSnapshot(
  raw: OrderRow["address_snapshot"],
): OrderAddressSnapshot | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.full_name !== "string" || typeof rec.line1 !== "string") {
    return null;
  }
  return {
    full_name: rec.full_name,
    phone: typeof rec.phone === "string" ? rec.phone : "",
    email: typeof rec.email === "string" ? rec.email : "",
    line1: rec.line1,
    line2: typeof rec.line2 === "string" ? rec.line2 : null,
    city: typeof rec.city === "string" ? rec.city : "",
    state: typeof rec.state === "string" ? rec.state : "",
    postal_code: typeof rec.postal_code === "string" ? rec.postal_code : "",
    country: typeof rec.country === "string" ? rec.country : "IN",
  };
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#faf5ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#17110e;">
    <div style="max-width:580px;margin:0 auto;background:#fffdf9;border:1px solid rgba(23,17,14,0.12);border-radius:24px;overflow:hidden;">
      <div style="background:#17110e;color:#faf5ef;padding:22px 28px;">
        <div style="font-size:20px;font-weight:900;letter-spacing:0.04em;color:#ff5a1f;">${escapeHtml(STORE_CONFIG.name)}</div>
        <div style="font-size:12px;opacity:0.75;margin-top:4px;font-style:italic;">${escapeHtml(STORE_CONFIG.tagline)}</div>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;">${escapeHtml(title)}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:18px 28px;border-top:1px solid rgba(23,17,14,0.08);font-size:12px;color:#5f534b;">
        Need help? Reply to <a href="mailto:${escapeHtml(STORE_CONFIG.contact.email)}" style="color:#ff5a1f;">${escapeHtml(STORE_CONFIG.contact.email)}</a> or message us on WhatsApp (${escapeHtml(STORE_CONFIG.contact.whatsappNumber)}).
      </div>
    </div>
  </body>
</html>`;
}

export async function sendOrderConfirmationEmail(params: {
  order: OrderRow;
  items: OrderItemRow[];
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) return;

  const address = parseAddressSnapshot(params.order.address_snapshot);
  const recipient = params.order.guest_email ?? address?.email;
  if (!recipient) return;

  const orderUrl = `${getSiteUrl()}/order/${params.order.id}${
    params.order.guest_token
      ? `?token=${encodeURIComponent(params.order.guest_token)}`
      : ""
  }`;

  const itemRows = params.items
    .map(
      (item) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid rgba(23,17,14,0.08);font-size:14px;">
          <strong>${escapeHtml(item.product_name)}</strong>
          ${
            item.variant_name
              ? `<div style="font-size:12px;color:#5f534b;">${escapeHtml(item.variant_name)}</div>`
              : ""
          }
        </td>
        <td style="padding:8px 12px;border-bottom:1px solid rgba(23,17,14,0.08);text-align:center;font-size:14px;">×${item.quantity}</td>
        <td style="padding:8px 0;border-bottom:1px solid rgba(23,17,14,0.08);text-align:right;font-size:14px;font-weight:700;">${escapeHtml(formatInr(item.price_at_purchase * item.quantity))}</td>
      </tr>`,
    )
    .join("");

  const html = wrapEmailLayout(
    `Order Confirmed · #${params.order.order_number}`,
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5f534b;">
      Thanks${address?.full_name ? ` ${escapeHtml(address.full_name)}` : ""}! Your payment has been confirmed and your 3D prints are queued on our print beds in ${escapeHtml(STORE_CONFIG.pickupCity)}.
    </p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">${itemRows}</table>
    <div style="background:#faf5ef;border-radius:16px;padding:14px 16px;font-size:13px;margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Subtotal:</span> <strong>${escapeHtml(formatInr(params.order.subtotal_paise))}</strong></div>
      ${
        params.order.discount_paise > 0
          ? `<div style="margin-bottom:4px;color:#15803d;">Discount: <strong>-${escapeHtml(formatInr(params.order.discount_paise))}</strong></div>`
          : ""
      }
      <div style="margin-bottom:4px;">Shipping: <strong>${params.order.shipping_paise === 0 ? "FREE" : escapeHtml(formatInr(params.order.shipping_paise))}</strong></div>
      <div style="font-size:15px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(23,17,14,0.1);">Total Paid: <strong>${escapeHtml(formatInr(params.order.total_paise))}</strong></div>
    </div>
    ${
      address
        ? `<p style="font-size:13px;color:#5f534b;margin:0 0 20px;">
            <strong>Shipping to:</strong><br/>
            ${escapeHtml(address.full_name)} · ${escapeHtml(address.phone)}<br/>
            ${escapeHtml(address.line1)}${address.line2 ? `, ${escapeHtml(address.line2)}` : ""}<br/>
            ${escapeHtml(address.city)}, ${escapeHtml(address.state)} - ${escapeHtml(address.postal_code)}
          </p>`
        : ""
    }
    <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:#ff5a1f;color:#fffdf9;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">
      Track Order Status
    </a>`,
  );

  await resend.emails.send({
    from: getFromEmail(),
    to: recipient,
    subject: `Order Confirmed #${params.order.order_number} | ${STORE_CONFIG.name}`,
    html,
  });
}

export async function sendOwnerNewOrderAlertEmail(params: {
  order: OrderRow;
  items: OrderItemRow[];
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) return;

  const ownerEmail =
    process.env.OWNER_ALERT_EMAIL ?? STORE_CONFIG.contact.email;
  const address = parseAddressSnapshot(params.order.address_snapshot);
  const adminUrl = `${getSiteUrl()}/admin`;

  const lines = params.items
    .map(
      (i) =>
        `<li>${escapeHtml(i.product_name)}${i.variant_name ? ` (${escapeHtml(i.variant_name)})` : ""} × ${i.quantity} — ${escapeHtml(formatInr(i.price_at_purchase * i.quantity))}</li>`,
    )
    .join("");

  const html = wrapEmailLayout(
    `New Paid Order #${params.order.order_number}`,
    `<p style="font-size:14px;margin:0 0 12px;">
      Amount: <strong>${escapeHtml(formatInr(params.order.total_paise))}</strong><br/>
      Customer: ${escapeHtml(address?.full_name ?? "Customer")} (${escapeHtml(params.order.guest_email ?? address?.email ?? "")})<br/>
      City / PIN: ${escapeHtml(address?.city ?? "")} ${escapeHtml(address?.postal_code ?? "")}
    </p>
    <ul style="font-size:14px;padding-left:18px;margin:0 0 20px;">${lines}</ul>
    <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#17110e;color:#fffdf9;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">
      Open Admin Dashboard
    </a>`,
  );

  await resend.emails.send({
    from: getFromEmail(),
    to: ownerEmail,
    subject: `[New Order] #${params.order.order_number} · ${formatInr(params.order.total_paise)}`,
    html,
  });
}

export async function sendPaymentFailedEmail(params: {
  order: OrderRow;
  reason?: string | null;
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) return;

  const address = parseAddressSnapshot(params.order.address_snapshot);
  const recipient = params.order.guest_email ?? address?.email;
  if (!recipient) return;

  const checkoutUrl = `${getSiteUrl()}/checkout`;
  const html = wrapEmailLayout(
    `Payment did not complete · #${params.order.order_number}`,
    `<p style="font-size:14px;line-height:1.6;color:#5f534b;margin:0 0 16px;">
      Your payment for order <strong>#${escapeHtml(params.order.order_number)}</strong> (${escapeHtml(formatInr(params.order.total_paise))}) could not be captured${params.reason ? `: ${escapeHtml(params.reason)}` : "."}
    </p>
    <p style="font-size:14px;line-height:1.6;color:#5f534b;margin:0 0 20px;">
      No worries — no money has been lost if your bank shows a pending hold (auto-refunded by Razorpay within 5–7 business days), and your cart is still saved.
    </p>
    <a href="${escapeHtml(checkoutUrl)}" style="display:inline-block;background:#ff5a1f;color:#fffdf9;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">
      Retry Checkout
    </a>`,
  );

  await resend.emails.send({
    from: getFromEmail(),
    to: recipient,
    subject: `Payment incomplete for #${params.order.order_number} | ${STORE_CONFIG.name}`,
    html,
  });
}

type QuoteRow = Database["public"]["Tables"]["quotes"]["Row"];

export async function sendQuoteReceivedEmails(params: {
  quote: QuoteRow;
}): Promise<void> {
  const resend = getResendClient();
  if (!resend) return;

  const { quote } = params;
  const quoteUrl = `${getSiteUrl()}/custom-print/quote/${quote.id}${
    quote.guest_token ? `?token=${encodeURIComponent(quote.guest_token)}` : ""
  }`;
  const adminUrl = `${getSiteUrl()}/admin`;

  const customerHtml = wrapEmailLayout(
    `Custom Print Quote Received · #${quote.quote_number}`,
    `<p style="font-size:14px;line-height:1.6;color:#5f534b;margin:0 0 16px;">
      Hi ${escapeHtml(quote.customer_name)}, we received your 3D model <strong>${escapeHtml(quote.original_filename)}</strong> (${escapeHtml(quote.material)}, ${quote.infill_percent}% infill, ${quote.layer_height_mm} mm layer, qty ${quote.quantity}).
    </p>
    ${
      quote.estimated_price_paise
        ? `<p style="font-size:14px;margin:0 0 16px;">Indicative studio estimate: <strong>${escapeHtml(formatInr(quote.estimated_price_paise))}</strong>. We will slice your file and confirm final pricing within 24 hours.</p>`
        : ""
    }
    <a href="${escapeHtml(quoteUrl)}" style="display:inline-block;background:#ff5a1f;color:#fffdf9;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">
      View Quote Status
    </a>`,
  );

  const ownerEmail =
    process.env.OWNER_ALERT_EMAIL ?? STORE_CONFIG.contact.email;
  const ownerHtml = wrapEmailLayout(
    `New Custom Quote #${quote.quote_number}`,
    `<p style="font-size:14px;margin:0 0 16px;">
      Customer: <strong>${escapeHtml(quote.customer_name)}</strong> (${escapeHtml(quote.customer_email)}, ${escapeHtml(quote.customer_phone)})<br/>
      File: ${escapeHtml(quote.original_filename)} (${(quote.file_size_bytes / (1024 * 1024)).toFixed(2)} MB)<br/>
      Specs: ${escapeHtml(quote.material)}${quote.color ? ` · ${escapeHtml(quote.color)}` : ""} · ${quote.infill_percent}% infill · ${quote.layer_height_mm} mm · Qty ${quote.quantity}
    </p>
    <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#17110e;color:#fffdf9;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">
      Review in Admin
    </a>`,
  );

  await Promise.allSettled([
    resend.emails.send({
      from: getFromEmail(),
      to: quote.customer_email,
      subject: `Custom Quote #${quote.quote_number} Received | ${STORE_CONFIG.name}`,
      html: customerHtml,
    }),
    resend.emails.send({
      from: getFromEmail(),
      to: ownerEmail,
      subject: `[Custom Quote] #${quote.quote_number} · ${quote.material}`,
      html: ownerHtml,
    }),
  ]);
}
