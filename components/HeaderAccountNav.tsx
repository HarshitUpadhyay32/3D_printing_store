import Link from "next/link";
import { ShieldCheck, User } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function HeaderAccountNav() {
  const auth = await getCurrentUser();

  if (!auth) {
    return (
      <Link
        href="/login"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "rounded-full text-xs",
        )}
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      {auth.profile?.role === "admin" ? (
        <Link
          href="/admin"
          className={cn(
            buttonVariants({ variant: "secondary", size: "sm" }),
            "gap-1.5 rounded-full text-xs",
          )}
        >
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Admin</span>
        </Link>
      ) : null}
      <Link
        href="/account"
        aria-label="My account"
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "gap-1.5 rounded-full text-xs",
        )}
      >
        <User className="size-3.5" aria-hidden="true" />
        <span className="hidden lg:inline">
          {auth.profile?.full_name?.split(" ")[0] ?? "Account"}
        </span>
      </Link>
    </div>
  );
}
