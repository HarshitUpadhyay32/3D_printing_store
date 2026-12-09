import { createClient } from "@supabase/supabase-js";
import type {
  Database,
  HeroTheme,
  Json,
  ProductDimensionsMm,
} from "@/lib/database.types";
import { hasSupabasePublicEnv } from "@/lib/db";
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  FALLBACK_REVIEWS,
  type CatalogCategory,
  type CatalogProduct,
  type CatalogReview,
  type CatalogVariant,
} from "@/lib/fallback-catalog";
import { STORE_CONFIG } from "@/lib/store-config";

function createAnonReadClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient<Database>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function parseHeroTheme(raw: Json | null): HeroTheme {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const rec = raw as Record<string, Json | undefined>;
    return {
      c:
        typeof rec.c === "string"
          ? rec.c
          : STORE_CONFIG.theme.defaultAccent,
      bg: typeof rec.bg === "string" ? rec.bg : STORE_CONFIG.theme.surface,
      c2: typeof rec.c2 === "string" ? rec.c2 : "#ffd9c9",
    };
  }
  return {
    c: STORE_CONFIG.theme.defaultAccent,
    bg: STORE_CONFIG.theme.surface,
    c2: "#ffd9c9",
  };
}

function parseDimensions(raw: Json | null): ProductDimensionsMm | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const rec = raw as Record<string, Json | undefined>;
    if (
      typeof rec.x === "number" &&
      typeof rec.y === "number" &&
      typeof rec.z === "number"
    ) {
      return { x: rec.x, y: rec.y, z: rec.z };
    }
  }
  return null;
}

export async function getCatalogData(): Promise<{
  categories: CatalogCategory[];
  products: CatalogProduct[];
  reviews: CatalogReview[];
}> {
  if (!hasSupabasePublicEnv()) {
    return {
      categories: FALLBACK_CATEGORIES,
      products: FALLBACK_PRODUCTS,
      reviews: FALLBACK_REVIEWS,
    };
  }

  const supabase = createAnonReadClient();
  if (!supabase) {
    return {
      categories: FALLBACK_CATEGORIES,
      products: FALLBACK_PRODUCTS,
      reviews: FALLBACK_REVIEWS,
    };
  }

  const [catRes, prodRes, varRes, revRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, description, image_url, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("is_hero", { ascending: false })
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("variants")
      .select("*")
      .eq("is_active", true)
      .order("price_paise", { ascending: true }),
    supabase
      .from("reviews")
      .select(
        "id, product_id, rating, title, body, is_verified_purchase, created_at",
      )
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  if (
    catRes.error ||
    prodRes.error ||
    !prodRes.data ||
    prodRes.data.length === 0
  ) {
    return {
      categories: FALLBACK_CATEGORIES,
      products: FALLBACK_PRODUCTS,
      reviews: FALLBACK_REVIEWS,
    };
  }

  const categories: CatalogCategory[] = catRes.data ?? [];
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const variantsByProduct = new Map<string, CatalogVariant[]>();
  for (const variant of varRes.data ?? []) {
    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.product_id, list);
  }

  const reviewStats = new Map<string, { sum: number; count: number }>();
  for (const review of revRes.data ?? []) {
    const current = reviewStats.get(review.product_id) ?? { sum: 0, count: 0 };
    current.sum += review.rating;
    current.count += 1;
    reviewStats.set(review.product_id, current);
  }

  const products: CatalogProduct[] = prodRes.data.map((row) => {
    const stats = reviewStats.get(row.id);
    const fallbackMatch = FALLBACK_PRODUCTS.find((p) => p.slug === row.slug);
    return {
      id: row.id,
      category_id: row.category_id,
      category: row.category_id ? (catMap.get(row.category_id) ?? null) : null,
      name: row.name,
      slug: row.slug,
      description: row.description,
      price_paise: row.price_paise,
      compare_at_price_paise: row.compare_at_price_paise,
      stock: row.stock,
      sku: row.sku,
      material: row.material,
      finish: row.finish,
      is_customizable: row.is_customizable,
      processing_days: row.processing_days,
      safety_note: row.safety_note,
      print_time_hours: row.print_time_hours,
      layer_height_mm: row.layer_height_mm,
      model_url: row.model_url,
      care_instructions: row.care_instructions,
      dimensions_mm: parseDimensions(row.dimensions_mm),
      weight_grams: row.weight_grams,
      images: row.images.length > 0 ? row.images : (fallbackMatch?.images ?? []),
      hero_image_url:
        row.hero_image_url ?? fallbackMatch?.hero_image_url ?? null,
      hero_theme: parseHeroTheme(row.hero_theme),
      is_featured: row.is_featured,
      is_hero: row.is_hero,
      variants: variantsByProduct.get(row.id) ?? [],
      rating_avg:
        stats && stats.count > 0
          ? Number((stats.sum / stats.count).toFixed(1))
          : (fallbackMatch?.rating_avg ?? 4.9),
      review_count:
        stats && stats.count > 0
          ? stats.count
          : (fallbackMatch?.review_count ?? 0),
    };
  });

  const prodMap = new Map(products.map((p) => [p.id, p]));
  const dbReviews: CatalogReview[] = (revRes.data ?? []).map((rev) => {
    const prod = prodMap.get(rev.product_id);
    return {
      id: rev.id,
      product_id: rev.product_id,
      product_name: prod?.name,
      product_slug: prod?.slug,
      author_name: "Verified Buyer",
      rating: rev.rating,
      title: rev.title,
      body: rev.body,
      is_verified_purchase: rev.is_verified_purchase,
      created_at: rev.created_at,
    };
  });

  return {
    categories,
    products,
    reviews: dbReviews.length > 0 ? dbReviews : FALLBACK_REVIEWS,
  };
}

export async function getProductBySlug(
  slug: string,
): Promise<{
  product: CatalogProduct | null;
  reviews: CatalogReview[];
  related: CatalogProduct[];
}> {
  const { products, reviews } = await getCatalogData();
  const product = products.find((item) => item.slug === slug) ?? null;
  if (!product) {
    return { product: null, reviews: [], related: [] };
  }

  const productReviews = reviews.filter((r) => r.product_id === product.id);
  const related = products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => {
      const aSame = a.category_id === product.category_id ? 1 : 0;
      const bSame = b.category_id === product.category_id ? 1 : 0;
      return bSame - aSame;
    })
    .slice(0, 4);

  return {
    product,
    reviews: productReviews,
    related,
  };
}
