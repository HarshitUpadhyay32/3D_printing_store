import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, hasSupabasePublicEnv } from "@/lib/db";

export async function POST(request: NextRequest) {
  if (hasSupabasePublicEnv()) {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  }

  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
