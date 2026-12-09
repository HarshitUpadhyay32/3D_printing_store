"use client";

import { useState } from "react";
import { MailCheck, Send } from "lucide-react";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    setStatus("submitting");
    setMessage(null);

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source: "home" }),
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setStatus("error");
        setMessage(payload.error ?? "Unable to subscribe right now.");
        return;
      }

      setStatus("success");
      setMessage(
        payload.message ?? "You're on the list! Watch your inbox for new drops.",
      );
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl rounded-[28px] border border-foreground/10 bg-[#f3eadf] p-7 sm:p-10"
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-lg space-y-1.5">
          <p className="font-serif-accent text-lg italic text-primary">
            Get on the print list
          </p>
          <h2
            id="newsletter-heading"
            className="font-marker text-2xl tracking-tight sm:text-3xl"
          >
            LIMITED DROPS &amp; NEW FILAMENTS
          </h2>
          <p className="text-sm text-muted-foreground">
            First dibs on small-batch figurines, silk colourways, and custom
            printing slots. Zero spam.
          </p>
        </div>

        <div className="w-full max-w-md space-y-2">
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 flex-1 rounded-full border border-foreground/15 bg-card px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#17110e] px-6 text-sm font-bold text-[#fffdf9] transition-transform hover:scale-[1.02] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span>{status === "submitting" ? "Joining..." : "Join"}</span>
              <Send className="size-3.5" aria-hidden="true" />
            </button>
          </form>

          {message ? (
            <p
              role={status === "error" ? "alert" : "status"}
              className={`flex items-center gap-1.5 px-2 text-xs font-medium ${
                status === "error" ? "text-destructive" : "text-emerald-700"
              }`}
            >
              {status === "success" ? (
                <MailCheck className="size-3.5" aria-hidden="true" />
              ) : null}
              <span>{message}</span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
