import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { sendQuoteReceivedEmails } from "@/lib/email";
import { estimateCustomPrintPrice } from "@/lib/quote-estimator";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  quoteCreateRequestSchema,
  sanitizePlainText,
} from "@/lib/validators";

function generateQuoteNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `3DL-Q-${y}${m}${d}-${suffix}`;
}

async function verifyTurnstileIfEnabled(token: string | undefined): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token);
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: form,
      },
    );
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`quote:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many quote submissions. Please wait a minute." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = quoteCreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quote details" },
      { status: 400 },
    );
  }

  const turnstileOk = await verifyTurnstileIfEnabled(parsed.data.turnstileToken);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: "CAPTCHA verification failed. Please retry." },
      { status: 400 },
    );
  }

  if (!hasSupabaseServiceEnv()) {
    return NextResponse.json(
      {
        error:
          "Quote persistence requires Supabase service credentials in .env.local.",
      },
      { status: 503 },
    );
  }

  const auth = await getCurrentUser();
  const quoteNumber = generateQuoteNumber();
  const guestToken = crypto.randomBytes(24).toString("hex");
  const estimate = estimateCustomPrintPrice({
    fileSizeBytes: parsed.data.fileSizeBytes,
    material: parsed.data.material,
    infillPercent: parsed.data.infillPercent,
    layerHeightMm: parsed.data.layerHeightMm,
    quantity: parsed.data.quantity,
  });

  const admin = createAdminSupabaseClient();
  const { data: quote, error } = await admin
    .from("quotes")
    .insert({
      quote_number: quoteNumber,
      user_id: auth?.user.id ?? null,
      guest_token: guestToken,
      customer_name: sanitizePlainText(parsed.data.customerName),
      customer_email: parsed.data.customerEmail.toLowerCase(),
      customer_phone: parsed.data.customerPhone.trim(),
      stl_file_path: parsed.data.stlFilePath,
      original_filename: sanitizePlainText(parsed.data.originalFilename),
      file_size_bytes: parsed.data.fileSizeBytes,
      material: parsed.data.material,
      color: parsed.data.color ? sanitizePlainText(parsed.data.color) : null,
      infill_percent: parsed.data.infillPercent,
      layer_height_mm: parsed.data.layerHeightMm,
      quantity: parsed.data.quantity,
      notes: parsed.data.notes ? sanitizePlainText(parsed.data.notes) : null,
      estimated_price_paise: estimate.midpointPaise,
      status: "requested",
    })
    .select("*")
    .single();

  if (error || !quote) {
    return NextResponse.json(
      { error: "Unable to save your custom quote request." },
      { status: 500 },
    );
  }

  await sendQuoteReceivedEmails({ quote }).catch(() => {
    // Non-blocking notification
  });

  return NextResponse.json({
    quoteId: quote.id,
    quoteNumber: quote.quote_number,
    guestToken: quote.guest_token,
    estimatedPricePaise: quote.estimated_price_paise,
  });
}
