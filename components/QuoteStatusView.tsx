"use client";

import { useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, FileBox, Lock, Sparkles } from "lucide-react";
import type { Database } from "@/lib/database.types";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";

type QuoteRow = Database["public"]["Tables"]["quotes"]["Row"];

interface QuoteStatusViewProps {
  quote: QuoteRow;
  signedDownloadUrl: string | null;
  guestToken: string | null;
}

export function QuoteStatusView({
  quote,
  signedDownloadUrl,
  guestToken,
}: QuoteStatusViewProps) {
  const router = useRouter();
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAcceptAndPay() {
    if (paying) return;
    setPaying(true);
    setError(null);

    try {
      const res = await fetch(`/api/quotes/${quote.id}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: guestToken ?? "" }),
      });

      const data = (await res.json()) as {
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
        keyId?: string;
        quoteNumber?: string;
        prefill?: { name: string; email: string; contact: string };
        error?: string;
      };

      if (!res.ok || !data.razorpayOrderId || !data.keyId) {
        setError(data.error ?? "Unable to start payment.");
        setPaying(false);
        return;
      }

      const RazorpayCtor = window.Razorpay;
      if (!RazorpayCtor) {
        setError("Razorpay script is still loading. Try again.");
        setPaying(false);
        return;
      }

      const rzp = new RazorpayCtor({
        key: data.keyId,
        amount: data.amountPaise ?? 0,
        currency: data.currency ?? "INR",
        name: STORE_CONFIG.name,
        description: `Custom Quote #${data.quoteNumber}`,
        order_id: data.razorpayOrderId,
        prefill: data.prefill ?? {
          name: quote.customer_name,
          email: quote.customer_email,
          contact: quote.customer_phone,
        },
        theme: { color: STORE_CONFIG.theme.defaultAccent },
        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
        handler: async (payRes) => {
          const verifyRes = await fetch(`/api/quotes/${quote.id}/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpayOrderId: payRes.razorpay_order_id,
              razorpayPaymentId: payRes.razorpay_payment_id,
              razorpaySignature: payRes.razorpay_signature,
            }),
          });
          if (!verifyRes.ok) {
            setError("Payment verification failed. Contact studio support.");
            setPaying(false);
            return;
          }
          router.refresh();
          setPaying(false);
        },
      });

      rzp.open();
    } catch {
      setError("Network error starting Razorpay checkout.");
      setPaying(false);
    }
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setRazorpayLoaded(true)}
      />

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <p className="font-serif-accent text-base italic text-primary">
            {STORE_CONFIG.name} Custom Quote
          </p>
          <h1 className="font-marker text-3xl tracking-tight sm:text-4xl">
            QUOTE #{quote.quote_number}
          </h1>
          <p className="text-xs text-muted-foreground">
            Submitted on{" "}
            {new Date(quote.created_at).toLocaleDateString("en-IN", {
              dateStyle: "medium",
            })}{" "}
            · Status: <strong className="uppercase">{quote.status}</strong>
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          <section className="space-y-4 rounded-[26px] border border-foreground/10 bg-card p-6 md:col-span-7">
            <div className="flex items-center gap-3">
              <FileBox className="size-8 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-base font-bold">
                  {quote.original_filename}
                </p>
                <p className="text-xs text-muted-foreground">
                  {(quote.file_size_bytes / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>

            <dl className="divide-y divide-border text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-muted-foreground">Material &amp; Colour</dt>
                <dd className="font-semibold">
                  {quote.material}
                  {quote.color ? ` · ${quote.color}` : ""}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-muted-foreground">Layer Height</dt>
                <dd className="font-semibold">{quote.layer_height_mm} mm</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-muted-foreground">Infill &amp; Quantity</dt>
                <dd className="font-semibold">
                  {quote.infill_percent}% · × {quote.quantity}
                </dd>
              </div>
              {quote.notes ? (
                <div className="py-2">
                  <dt className="text-xs font-bold uppercase text-muted-foreground">
                    Notes
                  </dt>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    {quote.notes}
                  </dd>
                </div>
              ) : null}
            </dl>

            {signedDownloadUrl ? (
              <a
                href={signedDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center rounded-full border border-foreground/15 bg-background px-4 text-xs font-bold hover:bg-muted"
              >
                Download Uploaded Model (1h signed link)
              </a>
            ) : null}
          </section>

          <section className="space-y-4 rounded-[26px] border border-foreground/10 bg-card p-6 md:col-span-5">
            <h2 className="text-base font-bold">Pricing &amp; Action</h2>

            {quote.status === "accepted" ? (
              <div className="space-y-2 rounded-2xl border border-emerald-600/25 bg-emerald-500/10 p-4 text-sm text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="size-5" aria-hidden="true" />
                  <span>Quote Paid &amp; Queued!</span>
                </div>
                {quote.quoted_price_paise ? (
                  <p className="font-extrabold">
                    Paid {formatInr(quote.quoted_price_paise)}
                  </p>
                ) : null}
                {quote.razorpay_payment_id ? (
                  <p className="font-mono text-xs">{quote.razorpay_payment_id}</p>
                ) : null}
              </div>
            ) : quote.status === "quoted" && quote.quoted_price_paise ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#17110e] p-4 text-[#faf5ef]">
                  <p className="text-xs uppercase text-[#faf5ef]/70">
                    Confirmed Studio Quote
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#ff5a1f]">
                    {formatInr(quote.quoted_price_paise)}
                  </p>
                </div>

                {quote.admin_notes ? (
                  <p className="text-xs text-muted-foreground">
                    Studio note: {quote.admin_notes}
                  </p>
                ) : null}

                {error ? (
                  <p className="text-xs font-semibold text-destructive">{error}</p>
                ) : null}

                <button
                  type="button"
                  disabled={paying || !razorpayLoaded}
                  onClick={handleAcceptAndPay}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50"
                >
                  <Lock className="size-4" aria-hidden="true" />
                  <span>
                    {paying
                      ? "Processing..."
                      : `Accept & Pay ${formatInr(quote.quoted_price_paise)}`}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl bg-muted/50 p-4 text-sm">
                <div className="flex items-center gap-2 font-bold">
                  <Clock className="size-4 text-primary" aria-hidden="true" />
                  <span>Awaiting Slicer Review</span>
                </div>
                {quote.estimated_price_paise ? (
                  <p className="text-xs text-muted-foreground">
                    Indicative estimate:{" "}
                    <strong>{formatInr(quote.estimated_price_paise)}</strong>
                  </p>
                ) : null}
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                  We&apos;ll email you once the exact print cost is confirmed.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
