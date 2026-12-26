import type { Metadata } from "next";
import { RenderBadge } from "@/components/render-badge";
import { PublicProductGrid } from "@/modules/products";
import { getCatalog } from "@/modules/products/server";

export const metadata: Metadata = { title: "Catalog" };

/**
 * S9 Public catalog: the ISR route of ADR-0007. The HTML is saved and served to
 * everyone. The server creates it again after 60 seconds or when a product changes.
 */
export default async function CatalogPage() {
  const { products, generatedAt } = await getCatalog();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">InventoryWeb catalog</h1>
        <RenderBadge strategy="ISR" generatedAt={generatedAt} />
      </div>
      {products ? (
        <PublicProductGrid products={products} />
      ) : (
        <p role="status" className="rounded-xl border bg-card p-6">
          The catalog is not ready yet. Reload the page in a moment.
        </p>
      )}
    </>
  );
}
