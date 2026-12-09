"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  FileBox,
  Layers,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { estimateCustomPrintPrice } from "@/lib/quote-estimator";
import { STORE_CONFIG } from "@/lib/store-config";
import { formatInr } from "@/lib/utils";
import {
  ALLOWED_MODEL_EXTENSIONS,
  indianPhoneSchema,
  MAX_MODEL_FILE_BYTES,
} from "@/lib/validators";

const MATERIAL_OPTIONS = [
  { name: "PLA", note: "Crisp matte figurines & desk gear" },
  { name: "Silk PLA", note: "Glossy metallic collector sheen" },
  { name: "PETG", note: "Tough functional stands & brackets" },
  { name: "TPU", note: "Flexible rubber-like parts" },
  { name: "UV Resin", note: "Ultra-fine 0.03 mm miniatures" },
] as const;

const COLOR_OPTIONS = [
  { name: "Studio Orange", hex: "#ff5a1f" },
  { name: "Matte Charcoal", hex: "#17110e" },
  { name: "Warm Chalk", hex: "#ede4d5" },
  { name: "Cobalt Blue", hex: "#2563eb" },
  { name: "Emerald Green", hex: "#16a34a" },
  { name: "Nebula Purple", hex: "#7c3aed" },
  { name: "Primer Grey", hex: "#6b7280" },
] as const;

const LAYER_OPTIONS = [
  { value: 0.03, label: "0.03 mm · 8K UV Resin" },
  { value: 0.12, label: "0.12 mm · Ultra Fine" },
  { value: 0.16, label: "0.16 mm · Studio Smooth" },
  { value: 0.2, label: "0.20 mm · Standard" },
  { value: 0.28, label: "0.28 mm · Draft / Fast" },
] as const;

const customPrintContactSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(80),
  customerEmail: z.string().trim().email("Enter a valid email address"),
  customerPhone: indianPhoneSchema,
  notes: z.string().trim().max(800).optional().or(z.literal("")),
});

type ContactValues = z.infer<typeof customPrintContactSchema>;

interface UploadedFileState {
  path: string;
  originalFilename: string;
  fileSizeBytes: number;
  signedUrl: string;
}

interface CustomPrintFormProps {
  userEmail: string | null;
  userName: string | null;
  userPhone: string | null;
  turnstileSiteKey: string | null;
}

export function CustomPrintForm({
  userEmail,
  userName,
  userPhone,
  turnstileSiteKey,
}: CustomPrintFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<UploadedFileState | null>(
    null,
  );

  const [material, setMaterial] =
    useState<(typeof MATERIAL_OPTIONS)[number]["name"]>("PLA");
  const [color, setColor] = useState<string>(COLOR_OPTIONS[0].name);
  const [layerHeightMm, setLayerHeightMm] = useState<number>(0.16);
  const [infillPercent, setInfillPercent] = useState<number>(20);
  const [quantity, setQuantity] = useState<number>(1);
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ContactValues>({
    resolver: zodResolver(customPrintContactSchema),
    defaultValues: {
      customerName: userName ?? "",
      customerEmail: userEmail ?? "",
      customerPhone: userPhone ?? "",
      notes: "",
    },
  });

  const estimate = useMemo(() => {
    return estimateCustomPrintPrice({
      fileSizeBytes: uploadedFile?.fileSizeBytes ?? 2 * 1024 * 1024,
      material,
      infillPercent,
      layerHeightMm,
      quantity,
    });
  }, [uploadedFile, material, infillPercent, layerHeightMm, quantity]);

  function handleMaterialChange(
    nextMaterial: (typeof MATERIAL_OPTIONS)[number]["name"],
  ) {
    setMaterial(nextMaterial);
    if (nextMaterial === "UV Resin") {
      setLayerHeightMm(0.03);
      setInfillPercent(100);
    } else if (layerHeightMm === 0.03) {
      setLayerHeightMm(0.16);
      setInfillPercent(20);
    }
  }

  function validateAndUpload(file: File) {
    setUploadError(null);
    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_MODEL_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext),
    );
    if (!validExt) {
      setUploadError("Unsupported file type. Please upload .stl, .obj, or .3mf.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_MODEL_FILE_BYTES) {
      setUploadError("File must be under 50 MB.");
      return;
    }

    setUploadProgress(0);
    const data = new FormData();
    data.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setUploadProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      setUploadProgress(null);
      try {
        const res = JSON.parse(xhr.responseText) as UploadedFileState & {
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && res.path) {
          setUploadedFile(res);
          setUploadError(null);
        } else {
          setUploadError(res.error ?? "Upload failed. Please try again.");
        }
      } catch {
        setUploadError("Unexpected upload response.");
      }
    };

    xhr.onerror = () => {
      setUploadProgress(null);
      setUploadError("Network error during upload. Please retry.");
    };

    xhr.send(data);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      validateAndUpload(file);
    }
  }

  async function onSubmit(values: ContactValues) {
    setSubmitError(null);
    if (!uploadedFile) {
      setSubmitError("Please upload your .stl, .obj, or .3mf model first.");
      return;
    }

    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: values.customerName,
          customerEmail: values.customerEmail,
          customerPhone: values.customerPhone,
          stlFilePath: uploadedFile.path,
          originalFilename: uploadedFile.originalFilename,
          fileSizeBytes: uploadedFile.fileSizeBytes,
          material,
          color,
          infillPercent,
          layerHeightMm,
          quantity,
          notes: values.notes ?? "",
          turnstileToken,
        }),
      });

      const payload = (await response.json()) as {
        quoteId?: string;
        guestToken?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.quoteId) {
        setSubmitError(
          payload.error ?? "Unable to submit quote request right now.",
        );
        return;
      }

      const tokenQs = payload.guestToken
        ? `?token=${encodeURIComponent(payload.guestToken)}`
        : "";
      router.push(`/custom-print/quote/${payload.quoteId}${tokenQs}`);
    } catch {
      setSubmitError("Network error while submitting quote.");
    }
  }

  return (
    <>
      {turnstileSiteKey ? (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
        />
      ) : null}

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <div className="rounded-[28px] border border-foreground/10 bg-[radial-gradient(circle_at_85%_20%,#ffd9c9_0%,transparent_55%),var(--card)] p-6 sm:p-10">
          <p className="font-serif-accent text-lg italic text-primary">
            {STORE_CONFIG.name} Custom Studio · {STORE_CONFIG.pickupCity}
          </p>
          <h1 className="font-marker mt-1 text-3xl tracking-tight sm:text-5xl">
            CUSTOM 3D PRINT QUOTE
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Upload your <code>.stl</code>, <code>.obj</code>, or{" "}
            <code>.3mf</code> file (up to 50 MB), choose your filament or 8K
            resin, see an instant estimate, and pay via Razorpay once our
            studio slices and confirms your quote.
          </p>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="grid gap-8 lg:grid-cols-12"
          noValidate
        >
          {/* Left 7 cols: File upload + Print specs + Contact */}
          <div className="space-y-6 lg:col-span-7">
            {/* Step 1: File Upload */}
            <section className="space-y-4 rounded-[26px] border border-foreground/10 bg-card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">1. Upload 3D Model</h2>
                <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold">
                  .STL · .OBJ · .3MF (Max 50 MB)
                </span>
              </div>

              {uploadedFile ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-600/30 bg-emerald-500/10 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileBox className="size-8 shrink-0 text-emerald-700" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {uploadedFile.originalFilename}
                      </p>
                      <p className="text-xs text-emerald-800">
                        {(uploadedFile.fileSizeBytes / (1024 * 1024)).toFixed(2)}{" "}
                        MB · Stored privately
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove uploaded file"
                    onClick={() => setUploadedFile(null)}
                    className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card hover:bg-muted"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed p-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                    isDragging
                      ? "border-primary bg-primary/8"
                      : "border-foreground/20 bg-background/60 hover:border-primary/60"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".stl,.obj,.3mf"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) validateAndUpload(f);
                    }}
                  />
                  <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary/12 text-primary">
                    <UploadCloud className="size-6" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-sm font-bold">
                      Drag &amp; drop your 3D file here, or click to browse
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Files are validated server-side and stored in a private
                      bucket with signed URLs.
                    </p>
                  </div>
                </div>
              )}

              {uploadProgress !== null ? (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Uploading model...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${uploadProgress}%` }}
                      className="h-full rounded-full bg-primary transition-all"
                    />
                  </div>
                </div>
              ) : null}

              {uploadError ? (
                <p role="alert" className="text-xs font-semibold text-destructive">
                  {uploadError}
                </p>
              ) : null}
            </section>

            {/* Step 2: Material, Colour & Print Settings */}
            <section className="space-y-5 rounded-[26px] border border-foreground/10 bg-card p-6">
              <h2 className="text-lg font-bold">2. Material &amp; Quality</h2>

              <div className="space-y-2">
                <span className="text-xs font-bold uppercase text-muted-foreground">
                  Material
                </span>
                <div className="grid gap-2 sm:grid-cols-3">
                  {MATERIAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => handleMaterialChange(opt.name)}
                      className={`rounded-2xl border p-3 text-left transition-all ${
                        material === opt.name
                          ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                          : "border-foreground/12 bg-background hover:bg-muted"
                      }`}
                    >
                      <p className="text-sm font-bold">{opt.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {opt.note}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase text-muted-foreground">
                    Preferred Colour
                  </span>
                  <span className="font-semibold">{color}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setColor(c.name)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        color === c.name
                          ? "border-primary bg-primary/10"
                          : "border-foreground/12 bg-background hover:bg-muted"
                      }`}
                    >
                      <span
                        style={{ backgroundColor: c.hex }}
                        className="size-3.5 rounded-full border border-foreground/20"
                      />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="layer-height"
                    className="text-xs font-bold uppercase text-muted-foreground"
                  >
                    Layer Quality
                  </label>
                  <select
                    id="layer-height"
                    value={layerHeightMm}
                    onChange={(e) => setLayerHeightMm(Number(e.target.value))}
                    className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-xs font-semibold outline-none"
                  >
                    {LAYER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="infill-range"
                      className="font-bold uppercase text-muted-foreground"
                    >
                      Infill Density
                    </label>
                    <span className="font-bold">{infillPercent}%</span>
                  </div>
                  <input
                    id="infill-range"
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={infillPercent}
                    onChange={(e) => setInfillPercent(Number(e.target.value))}
                    className="mt-2 h-2 w-full cursor-pointer accent-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs font-bold uppercase text-muted-foreground">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-full border border-foreground/15 bg-background px-2">
                  <button
                    type="button"
                    aria-label="Decrease print quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <Minus className="size-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-bold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase print quantity"
                    onClick={() => setQuantity((q) => Math.min(100, q + 1))}
                    className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* Step 3: Contact Info */}
            <section className="space-y-4 rounded-[26px] border border-foreground/10 bg-card p-6">
              <h2 className="text-lg font-bold">3. Contact &amp; Notes</h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="quote-name"
                    className="text-xs font-bold uppercase"
                  >
                    Full Name
                  </label>
                  <input
                    id="quote-name"
                    type="text"
                    {...form.register("customerName")}
                    className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {form.formState.errors.customerName ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.customerName.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quote-phone"
                    className="text-xs font-bold uppercase"
                  >
                    WhatsApp / Mobile (India)
                  </label>
                  <input
                    id="quote-phone"
                    type="tel"
                    placeholder="9876543210"
                    {...form.register("customerPhone")}
                    className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {form.formState.errors.customerPhone ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.customerPhone.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="quote-email"
                    className="text-xs font-bold uppercase"
                  >
                    Email for Quote Link
                  </label>
                  <input
                    id="quote-email"
                    type="email"
                    placeholder="you@example.com"
                    {...form.register("customerEmail")}
                    className="h-10 w-full rounded-full border border-foreground/15 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {form.formState.errors.customerEmail ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.customerEmail.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="quote-notes"
                    className="text-xs font-bold uppercase"
                  >
                    Scale / Strength / Orientation Notes (Optional)
                  </label>
                  <textarea
                    id="quote-notes"
                    rows={3}
                    placeholder="e.g. Scale to 15 cm tall, reinforce mounting tabs, or match another colour..."
                    {...form.register("notes")}
                    className="w-full rounded-2xl border border-foreground/15 bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
              </div>

              {turnstileSiteKey ? (
                <div
                  className="cf-turnstile"
                  data-sitekey={turnstileSiteKey}
                  data-callback={(token: string) => setTurnstileToken(token)}
                />
              ) : null}

              {submitError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                >
                  {submitError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-md transition-transform hover:scale-[1.01] disabled:opacity-50"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                <span>
                  {form.formState.isSubmitting
                    ? "Submitting Quote..."
                    : "Submit for Studio Quote"}
                </span>
              </button>
            </section>
          </div>

          {/* Right 5 cols: Instant Estimate Card */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-[26px] border border-foreground/10 bg-card p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-marker text-2xl">INSTANT ESTIMATE</h2>
                <Layers className="size-5 text-primary" aria-hidden="true" />
              </div>

              <div className="rounded-2xl bg-[#17110e] p-5 text-[#faf5ef]">
                <p className="text-xs font-semibold tracking-wider text-[#faf5ef]/70 uppercase">
                  {uploadedFile
                    ? `Estimate for ${uploadedFile.originalFilename}`
                    : "Indicative Sample (2 MB model)"}
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#ff5a1f] sm:text-3xl">
                  {formatInr(estimate.minPaise)} – {formatInr(estimate.maxPaise)}
                </p>
                <p className="mt-1 text-xs text-[#faf5ef]/75">
                  Est. studio turnaround: {estimate.estimatedDays}
                </p>
              </div>

              <dl className="divide-y divide-border text-xs sm:text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Material</dt>
                  <dd className="font-bold">{material}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Colour</dt>
                  <dd className="font-bold">{color}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Layer Height</dt>
                  <dd className="font-bold">{layerHeightMm} mm</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Infill Density</dt>
                  <dd className="font-bold">{infillPercent}%</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Quantity</dt>
                  <dd className="font-bold">× {quantity}</dd>
                </div>
              </dl>

              <div className="space-y-2 rounded-2xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
                <p className="flex items-center gap-2 font-bold text-foreground">
                  <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                  How quoting works
                </p>
                <ul className="space-y-1.5">
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>
                      We inspect wall thickness, supports, and exact filament
                      grams in our slicer.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>
                      You receive a confirmed INR quote link via email &amp; can
                      pay directly with UPI/Cards.
                    </span>
                  </li>
                </ul>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Looking for ready-to-print models?{" "}
                <Link href="/products" className="font-bold text-primary hover:underline">
                  Browse the shop
                </Link>
              </p>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
