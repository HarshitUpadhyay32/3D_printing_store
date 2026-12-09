import { Suspense } from "react";
import type { Metadata } from "next";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";
import { getCatalogData } from "@/lib/catalog";
import { STORE_CONFIG } from "@/lib/store-config";

export const metadata: Metadata = {
  title: "Shop All 3D Prints",
  description: `Browse Flexi, Figure, and Play collections from ${STORE_CONFIG.name}. Printed in PLA, Silk PLA, PETG, TPU, and 8K UV Resin across India.`,
};

async function ShopCatalogLoader() {
  const { categories, products } = await getCatalogData();
  return <ShopCatalogClient categories={categories} products={products} />;
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-40 animate-pulse rounded-[28px] bg-muted" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-[24px] bg-muted"
              />
            ))}
          </div>
        </div>
      }
    >
      <ShopCatalogLoader />
    </Suspense>
  );
}
