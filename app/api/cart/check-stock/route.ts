import { NextResponse } from "next/server";
import { getCatalogData } from "@/lib/catalog";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { cartStockCheckSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`stock-check:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many stock check requests." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = cartStockCheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid cart items" },
      { status: 400 },
    );
  }

  const { products } = await getCatalogData();
  const productMap = new Map(products.map((p) => [p.id, p]));

  const results = parsed.data.items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) {
      return {
        productId: item.productId,
        variantId: item.variantId ?? null,
        unitPricePaise: 0,
        maxStock: 0,
        available: false,
        name: "Unavailable product",
      };
    }

    const variant = item.variantId
      ? product.variants.find((v) => v.id === item.variantId)
      : product.variants[0];

    const unitPricePaise = variant?.price_paise ?? product.price_paise;
    const maxStock = variant?.stock ?? product.stock;

    return {
      productId: product.id,
      variantId: item.variantId ?? null,
      unitPricePaise,
      maxStock,
      available: maxStock > 0,
      insufficientStock: item.quantity > maxStock,
      name: product.name,
    };
  });

  return NextResponse.json({ items: results });
}
