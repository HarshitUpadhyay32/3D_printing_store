import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient, hasSupabasePublicEnv } from "@/lib/db";
import type { Database } from "@/lib/database.types";

export type UserProfile = Database["public"]["Tables"]["users"]["Row"];

export interface AuthenticatedContext {
  user: User;
  profile: UserProfile | null;
}

/**
 * Fetch the authenticated Supabase user and matching public profile row.
 * Uses `auth.getUser()` so JWT authenticity is verified server-side.
 */
export async function getCurrentUser(): Promise<AuthenticatedContext | null> {
  if (!hasSupabasePublicEnv()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user,
    profile: profile ?? null,
  };
}

/** Require an authenticated customer session for server pages/actions. */
export async function requireUser(
  nextPath = "/account",
): Promise<AuthenticatedContext> {
  const auth = await getCurrentUser();
  if (!auth) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return auth;
}

/** Require an authenticated admin user (`users.role === "admin"`) for `/admin` pages. */
export async function requireAdmin(
  nextPath = "/admin",
): Promise<AuthenticatedContext & { profile: UserProfile }> {
  const auth = await getCurrentUser();
  if (!auth) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (!auth.profile || auth.profile.role !== "admin") {
    redirect("/account?error=forbidden");
  }
  return {
    user: auth.user,
    profile: auth.profile,
  };
}

/** Verify admin identity inside API routes without redirecting. */
export async function getAdminApiUser(): Promise<
  (AuthenticatedContext & { profile: UserProfile }) | null
> {
  const auth = await getCurrentUser();
  if (!auth || !auth.profile || auth.profile.role !== "admin") {
    return null;
  }
  return {
    user: auth.user,
    profile: auth.profile,
  };
}
