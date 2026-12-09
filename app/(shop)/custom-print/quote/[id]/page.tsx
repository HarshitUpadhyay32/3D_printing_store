import crypto from "node:crypto";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { QuoteStatusView } from "@/components/QuoteStatusView";
import { getCurrentUser } from "@/lib/auth";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";

interface QuoteDetailPageProps {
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

async function QuotePageContent({ params, searchParams }: QuoteDetailPageProps) {
  if (!hasSupabaseServiceEnv()) {
    notFound();
  }

  const [{ id }, query, auth] = await Promise.all([
    params,
    searchParams,
    getCurrentUser(),
  ]);

  const admin = createAdminSupabaseClient();
  const { data: quote } = await admin
    .from("quotes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!quote) {
    notFound();
  }

  const isOwner = Boolean(auth && quote.user_id === auth.user.id);
  const isAdmin = auth?.profile?.role === "admin";
  const hasGuestAccess = tokensMatch(quote.guest_token, query.token);

  if (!isOwner && !isAdmin && !hasGuestAccess) {
    notFound();
  }

  const { data: signedData } = await admin.storage
    .from("custom-models")
    .createSignedUrl(quote.stl_file_path, 3600);

  return (
    <QuoteStatusView
      quote={quote}
      signedDownloadUrl={signedData?.signedUrl ?? null}
      guestToken={query.token ?? null}
    />
  );
}

export default function QuoteDetailPage(props: QuoteDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
          <div className="h-12 w-56 animate-pulse rounded-lg bg-muted" />
          <div className="h-64 animate-pulse rounded-[26px] bg-muted" />
        </div>
      }
    >
      <QuotePageContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
