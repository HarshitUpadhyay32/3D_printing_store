"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createBrowserSupabaseClient } from "@/lib/supabase-client";
import { STORE_CONFIG } from "@/lib/store-config";
import {
  magicLinkSchema,
  signInSchema,
  signUpSchema,
  type MagicLinkInput,
  type SignInInput,
  type SignUpInput,
} from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuthMode = "signin" | "signup" | "magic";

interface AuthFormProps {
  nextPath: string;
  initialError?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "You need an admin account to access the admin dashboard.",
  setup_required:
    "Supabase environment variables are not configured yet. Add them to .env.local to sign in.",
  callback_failed: "Could not verify your login link. Please try again.",
};

export function AuthForm({ nextPath, initialError }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [oauthPending, setOauthPending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(
    initialError ? (ERROR_MESSAGES[initialError] ?? initialError) : null,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const signInForm = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: "", email: "", phone: "", password: "" },
  });

  const magicForm = useForm<MagicLinkInput>({
    resolver: zodResolver(magicLinkSchema),
    defaultValues: { email: "" },
  });

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setServerError(null);
    setStatusMessage(null);
  }

  async function onGoogleSignIn() {
    setServerError(null);
    setStatusMessage(null);
    setOauthPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });
      if (error) {
        setServerError(error.message);
        setOauthPending(false);
      }
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Google sign-in.",
      );
      setOauthPending(false);
    }
  }

  async function onSignIn(values: SignInInput) {
    setServerError(null);
    setStatusMessage(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        setServerError(error.message);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Unable to sign in right now.",
      );
    }
  }

  async function onSignUp(values: SignUpInput) {
    setServerError(null);
    setStatusMessage(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            full_name: values.fullName,
            phone: values.phone ?? "",
          },
        },
      });
      if (error) {
        setServerError(error.message);
        return;
      }
      if (data.session) {
        router.push(nextPath);
        router.refresh();
        return;
      }
      setStatusMessage(
        "Account created! Check your email inbox to confirm your email address before signing in.",
      );
      signUpForm.reset();
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Unable to create your account right now.",
      );
    }
  }

  async function onMagicLink(values: MagicLinkInput) {
    setServerError(null);
    setStatusMessage(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOtp({
        email: values.email,
        options: {
          emailRedirectTo: redirectTo,
        },
      });
      if (error) {
        setServerError(error.message);
        return;
      }
      setStatusMessage(
        "One-tap login link sent! Check your email inbox to continue.",
      );
      magicForm.reset();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Unable to send login link.",
      );
    }
  }

  return (
    <Card className="w-full max-w-md rounded-[26px] border-foreground/10 shadow-[0_18px_40px_-24px_rgba(23,17,14,0.3)]">
      <CardHeader>
        <p className="font-serif-accent text-sm italic text-primary">
          {STORE_CONFIG.name} · {STORE_CONFIG.tagline}
        </p>
        <CardTitle className="text-xl font-bold">
          {mode === "signin"
            ? "Welcome back"
            : mode === "signup"
              ? "Create your account"
              : "Email OTP sign-in"}
        </CardTitle>
        <CardDescription>
          Track orders, manage Indian shipping addresses, and access custom STL
          quotes.
        </CardDescription>

        <Button
          type="button"
          variant="outline"
          onClick={onGoogleSignIn}
          disabled={oauthPending}
          className="mt-3 h-10 w-full gap-2 rounded-full font-semibold"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            aria-hidden="true"
            focusable="false"
          >
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12Z"
            />
          </svg>
          {oauthPending ? "Connecting to Google..." : "Continue with Google"}
        </Button>

        <div className="relative my-2 flex items-center justify-center">
          <span className="w-full border-t border-border" />
          <span className="bg-card px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            or with email
          </span>
          <span className="w-full border-t border-border" />
        </div>

        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1"
        >
          {(
            [
              { id: "signin", label: "Sign in" },
              { id: "signup", label: "Sign up" },
              { id: "magic", label: "Email OTP" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => switchMode(tab.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                mode === tab.id
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {serverError ? (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {serverError}
          </div>
        ) : null}

        {statusMessage ? (
          <div
            role="status"
            className="rounded-2xl border border-border bg-muted px-3.5 py-2.5 text-sm text-foreground"
          >
            {statusMessage}
          </div>
        ) : null}

        {mode === "signin" ? (
          <form
            onSubmit={signInForm.handleSubmit(onSignIn)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="signin-email">Email</Label>
              <Input
                id="signin-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(signInForm.formState.errors.email)}
                {...signInForm.register("email")}
              />
              {signInForm.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {signInForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signin-password">Password</Label>
              <Input
                id="signin-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(signInForm.formState.errors.password)}
                {...signInForm.register("password")}
              />
              {signInForm.formState.errors.password ? (
                <p className="text-xs text-destructive">
                  {signInForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="h-10 w-full rounded-full font-semibold"
              disabled={signInForm.formState.isSubmitting}
            >
              {signInForm.formState.isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        ) : null}

        {mode === "signup" ? (
          <form
            onSubmit={signUpForm.handleSubmit(onSignUp)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="signup-name">Full name</Label>
              <Input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Sharma"
                aria-invalid={Boolean(signUpForm.formState.errors.fullName)}
                {...signUpForm.register("fullName")}
              />
              {signUpForm.formState.errors.fullName ? (
                <p className="text-xs text-destructive">
                  {signUpForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-email">Email</Label>
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(signUpForm.formState.errors.email)}
                {...signUpForm.register("email")}
              />
              {signUpForm.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {signUpForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-phone">Indian mobile (optional)</Label>
              <Input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                placeholder="9876543210"
                aria-invalid={Boolean(signUpForm.formState.errors.phone)}
                {...signUpForm.register("phone")}
              />
              {signUpForm.formState.errors.phone ? (
                <p className="text-xs text-destructive">
                  {signUpForm.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password">Password</Label>
              <Input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(signUpForm.formState.errors.password)}
                {...signUpForm.register("password")}
              />
              {signUpForm.formState.errors.password ? (
                <p className="text-xs text-destructive">
                  {signUpForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="h-10 w-full rounded-full font-semibold"
              disabled={signUpForm.formState.isSubmitting}
            >
              {signUpForm.formState.isSubmitting
                ? "Creating account..."
                : "Create account"}
            </Button>
          </form>
        ) : null}

        {mode === "magic" ? (
          <form
            onSubmit={magicForm.handleSubmit(onMagicLink)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="magic-email">Email</Label>
              <Input
                id="magic-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(magicForm.formState.errors.email)}
                {...magicForm.register("email")}
              />
              {magicForm.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {magicForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="h-10 w-full rounded-full font-semibold"
              disabled={magicForm.formState.isSubmitting}
            >
              {magicForm.formState.isSubmitting
                ? "Sending link..."
                : "Send sign-in link"}
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
