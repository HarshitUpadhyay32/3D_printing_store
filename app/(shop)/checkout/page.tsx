import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { getCurrentUser } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { createServerSupabaseClient, hasSupabasePublicEnv } from "@/lib/db";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your 3D print order with UPI, cards, or netbanking via Razorpay.",
};

async function CheckoutLoader() {
  const auth = await getCurrentUser();
  let savedAddresses: Database["public"]["Tables"]["addresses"]["Row"][] = [];

  if (auth && hasSupabasePublicEnv()) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    savedAddresses = data ?? [];
  }

  return (
    <CheckoutForm
      userEmail={auth?.profile?.email ?? auth?.user.email ?? null}
      userName={auth?.profile?.full_name ?? null}
      userPhone={auth?.profile?.phone ?? null}
      savedAddresses={savedAddresses}
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-12 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-[26px] bg-muted lg:col-span-7" />
            <div className="h-72 animate-pulse rounded-[26px] bg-muted lg:col-span-5" />
          </div>
        </div>
      }
    >
      <CheckoutLoader />
    </Suspense>
  );
}
