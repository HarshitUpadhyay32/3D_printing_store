"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { Database } from "@/lib/database.types";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";
import {
  indianPhoneSchema,
  indianPinCodeSchema,
} from "@/lib/validators";
import { useCartStore } from "@/store/cart";

type SavedAddressRow = Database["public"]["Tables"]["addresses"]["Row"];

interface RazorpayPaymentResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  theme: {
    color: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpayPaymentResponse) => void;
}

interface RazorpayInstance {
  on: (
    event: "payment.failed",
    cb: (response: { error?: { description?: string } }) => void,
  ) => void;
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

const checkoutFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  fullName: z.string().trim().min(2, "Enter recipient full name").max(80),
  phone: indianPhoneSchema,
  postalCode: indianPinCodeSchema,
  line1: z
    .string()
    .trim()
    .min(5, "Enter flat/house no., building, and street")
    .max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter city").max(64),
  state: z.string().trim().min(2, "Enter state").max(64),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  saveAddress: z.boolean(),
});

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

interface CheckoutFormProps {
  userEmail: string | null;
  userName: string | null;
  userPhone: string | null;
  savedAddresses: SavedAddressRow[];
}

export function CheckoutForm({
  userEmail,
  userName,
  userPhone,
  savedAddresses,
}: CheckoutFormProps) {
  const router = useRouter();
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const items = useCartStore((state) => state.items);
  const appliedCoupon = useCartStore((state) => state.appliedCoupon);
  const getSubtotalPaise = useCartStore((state) => state.getSubtotalPaise);
  const toOrderPayload = useCartStore((state) => state.toOrderPayload);
  const clearCart = useCartStore((state) => state.clearCart);

  const [step, setStep] = useState<1 | 2>(1);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [pinLookupStatus, setPinLookupStatus] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const defaultAddr =
    savedAddresses.find((a) => a.is_default) ?? savedAddresses[0] ?? null;

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      email: userEmail ?? "",
      fullName: defaultAddr?.full_name ?? userName ?? "",
      phone: defaultAddr?.phone ?? userPhone ?? "",
      postalCode: defaultAddr?.postal_code ?? "",
      line1: defaultAddr?.line1 ?? "",
      line2: defaultAddr?.line2 ?? "",
      city: defaultAddr?.city ?? "",
      state: defaultAddr?.state ?? "",
      notes: "",
      saveAddress: false,
    },
  });

  const watchedPin = form.watch("postalCode");

  useEffect(() => {
    if (!/^[1-9][0-9]{5}$/.test(watchedPin)) {
      setPinLookupStatus(null);
      return;
    }
    let active = true;
    fetch(`/api/shipping/pincode?code=${encodeURIComponent(watchedPin)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { city?: string; state?: string } | null) => {
        if (!active || !data) return;
        if (data.city && !form.getValues("city")) {
          form.setValue("city", data.city, { shouldValidate: true });
        }
        if (data.state) {
          form.setValue("state", data.state, { shouldValidate: true });
        }
        setPinLookupStatus(
          data.city && data.state
            ? `Auto-detected: ${data.city}, ${data.state}`
            : data.state
              ? `Detected state: ${data.state}`
              : null,
        );
      })
      .catch(() => {
        // Optional helper
      });
    return () => {
      active = false;
    };
  }, [watchedPin, form]);

  function applySavedAddress(addr: SavedAddressRow) {
    form.setValue("fullName", addr.full_name, { shouldValidate: true });
    form.setValue("phone", addr.phone, { shouldValidate: true });
    form.setValue("line1", addr.line1, { shouldValidate: true });
    form.setValue("line2", addr.line2 ?? "", { shouldValidate: true });
    form.setValue("city", addr.city, { shouldValidate: true });
    form.setValue("state", addr.state, { shouldValidate: true });
    form.setValue("postalCode", addr.postal_code, { shouldValidate: true });
  }

  async function handleContinueToReview() {
    const valid = await form.trigger([
      "email",
      "fullName",
      "phone",
      "postalCode",
      "line1",
      "city",
      "state",
    ]);
    if (valid) {
      setErrorMessage(null);
      setStep(2);
    }
  }

  async function handleCheckoutSubmit(values: CheckoutFormValues) {
    if (submitLockRef.current || isPaying) return;
    if (items.length === 0) {
      setErrorMessage("Your cart is empty.");
      return;
    }

    submitLockRef.current = true;
    setIsPaying(true);
    setErrorMessage(null);
    setStatusMessage("Creating secure Razorpay order...");

    try {
      const createResponse = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: toOrderPayload(),
          couponCode: appliedCoupon?.code ?? "",
          notes: values.notes ?? "",
          saveAddress: Boolean(userEmail && values.saveAddress),
          address: {
            email: values.email,
            fullName: values.fullName,
            phone: values.phone,
            line1: values.line1,
            line2: values.line2 ?? "",
            city: values.city,
            state: values.state,
            postalCode: values.postalCode,
            country: "IN",
          },
        }),
      });

      const createData = (await createResponse.json()) as {
        orderId?: string;
        orderNumber?: string;
        guestToken?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
        keyId?: string;
        prefill?: { name: string; email: string; contact: string };
        error?: string;
      };

      if (
        !createResponse.ok ||
        !createData.orderId ||
        !createData.razorpayOrderId ||
        !createData.keyId
      ) {
        setErrorMessage(
          createData.error ?? "Could not start checkout. Please try again.",
        );
        setStatusMessage(null);
        setIsPaying(false);
        submitLockRef.current = false;
        return;
      }

      const RazorpayCtor = window.Razorpay;
      if (!RazorpayCtor) {
        setErrorMessage(
          "Razorpay Checkout script is still loading. Please try again in a second.",
        );
        setStatusMessage(null);
        setIsPaying(false);
        submitLockRef.current = false;
        return;
      }

      setStatusMessage("Opening Razorpay Checkout...");

      const rzp = new RazorpayCtor({
        key: createData.keyId,
        amount: createData.amountPaise ?? 0,
        currency: createData.currency ?? "INR",
        name: STORE_CONFIG.name,
        description: `Order #${createData.orderNumber}`,
        order_id: createData.razorpayOrderId,
        prefill: createData.prefill ?? {
          name: values.fullName,
          email: values.email,
          contact: values.phone,
        },
        theme: {
          color: STORE_CONFIG.theme.defaultAccent,
        },
        modal: {
          ondismiss: () => {
            setStatusMessage(null);
            setErrorMessage(
              "Payment cancelled. Your order remains pending and your cart is intact.",
            );
            setIsPaying(false);
            submitLockRef.current = false;
          },
        },
        handler: async (paymentRes) => {
          setStatusMessage("Verifying payment signature...");
          try {
            const verifyRes = await fetch("/api/orders/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: createData.orderId,
                razorpayOrderId: paymentRes.razorpay_order_id,
                razorpayPaymentId: paymentRes.razorpay_payment_id,
                razorpaySignature: paymentRes.razorpay_signature,
              }),
            });

            const verifyJson = (await verifyRes.json()) as {
              ok?: boolean;
              orderId?: string;
              guestToken?: string | null;
              error?: string;
            };

            if (!verifyRes.ok || !verifyJson.ok) {
              setErrorMessage(
                verifyJson.error ??
                  "Payment verification pending. Check your email or order link shortly.",
              );
              setStatusMessage(null);
              setIsPaying(false);
              submitLockRef.current = false;
              return;
            }

            clearCart();
            const tokenQs = verifyJson.guestToken
              ? `?token=${encodeURIComponent(verifyJson.guestToken)}`
              : "";
            router.push(`/order/${verifyJson.orderId}${tokenQs}`);
          } catch {
            setErrorMessage(
              "Network error verifying payment. If debited, webhook confirmation will update your order automatically.",
            );
            setStatusMessage(null);
            setIsPaying(false);
            submitLockRef.current = false;
          }
        },
      });

      rzp.on("payment.failed", (failedEvent) => {
        setStatusMessage(null);
        setErrorMessage(
          failedEvent.error?.description ??
            "Payment failed. Your cart is saved — please retry with UPI, card, or netbanking.",
        );
        setIsPaying(false);
        submitLockRef.current = false;
      });

      rzp.open();
    } catch {
      setErrorMessage("Unexpected checkout error. Please try again.");
      setStatusMessage(null);
      setIsPaying(false);
      submitLockRef.current = false;
    }
  }

  const safeItems = hasHydrated ? items : [];
  const subtotalPaise = hasHydrated ? getSubtotalPaise() : 0;
  const discountPaise = Math.min(
    subtotalPaise,
    appliedCoupon?.discountPaise ?? 0,
  );
  const afterDiscount = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise =
    safeItems.length === 0 ||
    afterDiscount >= STORE_CONFIG.freeShippingThresholdPaise
      ? 0
      : STORE_CONFIG.flatShippingPaise;
  const totalPaise = afterDiscount + shippingPaise;

  if (hasHydrated && safeItems.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center gap-4 rounded-[28px] border border-dashed border-foreground/20 bg-card px-6 py-16 text-center">
        <ShoppingBag className="size-10 text-muted-foreground" aria-hidden="true" />
        <h1 className="font-marker text-2xl">YOUR CART IS EMPTY</h1>
        <p className="text-sm text-muted-foreground">
          Add a 3D print to your cart before checking out.
        </p>
        <Link
          href="/products"
          className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground"
        >
          Browse Prints
        </Link>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setRazorpayLoaded(true)}
      />

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to Cart
            </Link>
            <h1 className="font-marker mt-1 text-3xl tracking-tight sm:text-4xl">
              CHECKOUT
            </h1>
          </div>

          {!userEmail ? (
            <Link
              href="/login?next=/checkout"
              className="rounded-full border border-foreground/15 bg-card px-4 py-2 text-xs font-bold hover:bg-muted"
            >
              Have an account? Sign in
            </Link>
          ) : (
            <span className="rounded-full bg-secondary px-3.5 py-1.5 text-xs font-semibold">
              Signed in as {userEmail}
            </span>
          )}
        </div>

        {/* Step pills */}
        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`rounded-full px-4 py-1.5 ${
              step === 1
                ? "bg-foreground text-background"
                : "bg-card text-foreground/70 border border-foreground/10"
            }`}
          >
            1. Contact &amp; Shipping Address
          </button>
          <span className="text-muted-foreground">→</span>
          <button
            type="button"
            onClick={handleContinueToReview}
            className={`rounded-full px-4 py-1.5 ${
              step === 2
                ? "bg-primary text-primary-foreground"
                : "bg-card text-foreground/70 border border-foreground/10"
            }`}
          >
            2. Review &amp; Pay (UPI / Cards)
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-[20px] border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
          >
            {errorMessage}
          </div>
        ) : null}

        {statusMessage ? (
          <div
            role="status"
            className="rounded-[20px] border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-foreground"
          >
            {statusMessage}
          </div>
        ) : null}

        <form
          onSubmit={form.handleSubmit(handleCheckoutSubmit)}
          className="grid gap-8 lg:grid-cols-12"
          noValidate
        >
          {/* Left column: Address & Review steps */}
          <div className="space-y-6 lg:col-span-7">
            {savedAddresses.length > 0 && step === 1 ? (
              <div className="rounded-[24px] border border-foreground/10 bg-card p-5">
                <p className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
                  Saved Addresses
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="rounded-2xl border border-foreground/15 bg-background p-3 text-left text-xs transition-colors hover:border-primary"
                    >
                      <p className="font-bold">{addr.full_name}</p>
                      <p className="text-muted-foreground">
                        {addr.line1}, {addr.city} - {addr.postal_code}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-5 rounded-[26px] border border-foreground/10 bg-card p-6">
                <h2 className="text-lg font-bold">Contact &amp; Delivery Details</h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="checkout-email"
                      className="text-xs font-bold uppercase"
                    >
                      Email for order updates
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      {...form.register("email")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {form.formState.errors.email ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.email.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-name"
                      className="text-xs font-bold uppercase"
                    >
                      Full Name
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      autoComplete="name"
                      {...form.register("fullName")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {form.formState.errors.fullName ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.fullName.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-phone"
                      className="text-xs font-bold uppercase"
                    >
                      Mobile Number (India)
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="9876543210"
                      {...form.register("phone")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {form.formState.errors.phone ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.phone.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-pin"
                      className="text-xs font-bold uppercase"
                    >
                      6-Digit PIN Code
                    </label>
                    <input
                      id="checkout-pin"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="560001"
                      {...form.register("postalCode")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {pinLookupStatus ? (
                      <p className="text-xs text-emerald-700">{pinLookupStatus}</p>
                    ) : null}
                    {form.formState.errors.postalCode ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.postalCode.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-city"
                      className="text-xs font-bold uppercase"
                    >
                      City
                    </label>
                    <input
                      id="checkout-city"
                      type="text"
                      {...form.register("city")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {form.formState.errors.city ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.city.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="checkout-line1"
                      className="text-xs font-bold uppercase"
                    >
                      Address Line 1
                    </label>
                    <input
                      id="checkout-line1"
                      type="text"
                      placeholder="Flat / House No., Building, Street"
                      {...form.register("line1")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {form.formState.errors.line1 ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.line1.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-line2"
                      className="text-xs font-bold uppercase"
                    >
                      Landmark / Area (Optional)
                    </label>
                    <input
                      id="checkout-line2"
                      type="text"
                      {...form.register("line2")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-state"
                      className="text-xs font-bold uppercase"
                    >
                      State
                    </label>
                    <input
                      id="checkout-state"
                      type="text"
                      {...form.register("state")}
                      className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {form.formState.errors.state ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.state.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="checkout-notes"
                      className="text-xs font-bold uppercase"
                    >
                      Print Customisation / Delivery Notes (Optional)
                    </label>
                    <textarea
                      id="checkout-notes"
                      rows={2}
                      placeholder="e.g. Name engraving text for personalised keychain or delivery instructions"
                      {...form.register("notes")}
                      className="w-full rounded-2xl border border-foreground/15 bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                </div>

                {userEmail ? (
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      {...form.register("saveAddress")}
                      className="accent-primary"
                    />
                    <span>Save this shipping address to my account</span>
                  </label>
                ) : null}

                <button
                  type="button"
                  onClick={handleContinueToReview}
                  className="inline-flex h-11 w-full items-center justify-center rounded-full bg-foreground text-sm font-bold text-background"
                >
                  Continue to Review &amp; Pay
                </button>
              </div>
            ) : (
              <div className="space-y-5 rounded-[26px] border border-foreground/10 bg-card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Review Shipping &amp; Payment</h2>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Edit Address
                  </button>
                </div>

                <div className="rounded-2xl border border-border bg-background p-4 text-sm">
                  <p className="font-bold">{form.getValues("fullName")}</p>
                  <p className="text-muted-foreground">
                    {form.getValues("email")} · {form.getValues("phone")}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {form.getValues("line1")}
                    {form.getValues("line2")
                      ? `, ${form.getValues("line2")}`
                      : ""}
                    , {form.getValues("city")}, {form.getValues("state")} -{" "}
                    {form.getValues("postalCode")}
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-background p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-bold">
                      <Truck className="size-4 text-primary" aria-hidden="true" />
                      Standard Pan-India Courier (Shiprocket)
                    </span>
                    <span className="font-bold">
                      {shippingPaise === 0 ? "FREE" : formatInr(shippingPaise)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Dispatched from {STORE_CONFIG.pickupCity} in protective
                    cushioning (typically 2–6 business days).
                  </p>
                </div>

                <div className="rounded-2xl border border-primary/25 bg-primary/8 p-4 text-xs text-foreground/85">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                    <span>Razorpay Standard Checkout (UPI, Cards, Netbanking, Wallets)</span>
                  </div>
                  <p className="mt-1">
                    Totals are recalculated securely on our server before opening
                    Razorpay. Your card or UPI details never touch our servers.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isPaying || !razorpayLoaded}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-md transition-transform hover:scale-[1.01] disabled:opacity-50"
                >
                  <Lock className="size-4" aria-hidden="true" />
                  <span>
                    {isPaying
                      ? "Processing..."
                      : `Pay ${formatInr(totalPaise)} with Razorpay`}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Right column: Full transparent pricing breakdown (KYC requirement) */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-4 rounded-[26px] border border-foreground/10 bg-card p-6 shadow-xs">
              <h2 className="font-marker text-2xl">ORDER SUMMARY</h2>

              <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
                {safeItems.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantId ?? "default"}`}
                    className="flex items-center gap-3 text-sm"
                  >
                    <Image
                      src={
                        item.imageUrl ??
                        "/images/products/metro-articulated-dragon.webp"
                      }
                      alt={item.name}
                      width={52}
                      height={52}
                      className="size-13 shrink-0 rounded-xl bg-muted/40 object-contain p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.variantName ?? "Standard"} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-bold">
                      {formatInr(item.unitPricePaise * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatInr(subtotalPaise)}</span>
                </div>
                {discountPaise > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon ({appliedCoupon?.code})</span>
                    <span>-{formatInr(discountPaise)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span>
                    {shippingPaise === 0 ? "FREE" : formatInr(shippingPaise)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-lg font-extrabold">
                  <span>Total Payable (INR)</span>
                  <span>{formatInr(totalPaise)}</span>
                </div>
                <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <CheckCircle2 className="size-3.5 text-emerald-600" aria-hidden="true" />
                  <span>
                    {STORE_CONFIG.gstIncluded
                      ? "All prices inclusive of GST. No hidden charges."
                      : "Applicable taxes included at checkout."}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
