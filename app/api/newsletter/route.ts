import { NextResponse } from "next/server";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { newsletterSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`newsletter:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again in a minute." },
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
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email address" },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();

  if (!hasSupabaseServiceEnv()) {
    return NextResponse.json({
      ok: true,
      message: "Subscribed in preview mode! Connect Supabase to store emails.",
    });
  }

  try {
    const admin = createAdminSupabaseClient();
    const { error } = await admin.from("newsletter_subscribers").upsert(
      {
        email,
        source: parsed.data.source,
        is_active: true,
      },
      { onConflict: "email" },
    );

    if (error) {
      return NextResponse.json(
        { error: "Could not save subscription right now." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: "You're on the list! Watch your inbox for new 3D drops.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unexpected error saving subscription." },
      { status: 500 },
    );
  }
}
