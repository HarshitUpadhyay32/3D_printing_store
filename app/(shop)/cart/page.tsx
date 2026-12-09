import type { Metadata } from "next";
import { CartPageClient } from "@/components/CartPageClient";

export const metadata: Metadata = {
  title: "Your Cart",
  description: "Review your 3D prints, apply coupon codes, and proceed to UPI/card checkout.",
};

export default function CartPage() {
  return <CartPageClient />;
}
