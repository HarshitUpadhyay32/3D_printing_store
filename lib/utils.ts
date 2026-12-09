export { cn } from "cn";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Format integer paise as INR currency string (e.g., 149900 -> "₹1,499"). */
export function formatInr(paise: number): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safePaise / 100;
  return safePaise % 100 === 0
    ? inrWholeFormatter.format(rupees)
    : inrFormatter.format(rupees);
}

/** Guard redirect targets so open redirects to external origins are never allowed. */
export function safeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/account",
): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return fallback;
  }
  return nextPath;
}
