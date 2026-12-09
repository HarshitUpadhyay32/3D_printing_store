import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomPrintForm } from "@/components/CustomPrintForm";
import { getCurrentUser } from "@/lib/auth";
import { STORE_CONFIG } from "@/lib/store-config";

export const metadata: Metadata = {
  title: "Custom 3D Print Quote",
  description: `Upload your STL, OBJ, or 3MF file (up to 50 MB) and request a custom 3D printing quote from ${STORE_CONFIG.name}.`,
};

async function CustomPrintLoader() {
  const auth = await getCurrentUser();
  return (
    <CustomPrintForm
      userEmail={auth?.profile?.email ?? auth?.user.email ?? null}
      userName={auth?.profile?.full_name ?? null}
      userPhone={auth?.profile?.phone ?? null}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
    />
  );
}

export default function CustomPrintPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-44 animate-pulse rounded-[28px] bg-muted" />
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-[26px] bg-muted lg:col-span-7" />
            <div className="h-80 animate-pulse rounded-[26px] bg-muted lg:col-span-5" />
          </div>
        </div>
      }
    >
      <CustomPrintLoader />
    </Suspense>
  );
}
