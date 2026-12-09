import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, hasSupabasePublicEnv } from "@/lib/db";
import { safeRedirectPath } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = safeRedirectPath(searchParams.get("next"), "/account");

  if (!hasSupabasePublicEnv()) {
    return NextResponse.redirect(
      new URL("/login?error=setup_required", origin),
    );
  }

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=callback_failed", origin));
}
