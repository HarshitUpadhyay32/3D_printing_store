import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { safeRedirectPath } from "@/lib/utils";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = safeRedirectPath(params.next, "/account");
  const auth = await getCurrentUser();

  if (auth) {
    redirect(nextPath);
  }

  return <AuthForm nextPath={nextPath} initialError={params.error} />;
}

export default function LoginPage(props: LoginPageProps) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-6xl items-center justify-center px-4 py-12 sm:px-6">
      <Suspense
        fallback={
          <div className="h-[420px] w-full max-w-md animate-pulse rounded-xl border bg-card" />
        }
      >
        <LoginContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
