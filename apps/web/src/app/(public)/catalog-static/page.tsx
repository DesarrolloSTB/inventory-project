import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { RenderBadge } from "@/components/render-badge";
import { PublicCatalog } from "@/modules/products";

export const metadata: Metadata = { title: "Static catalog" };

/**
 * S10 Static catalog: the Jamstack route of ADR-0007. The build creates this HTML
 * without products, so a CDN can serve it. The browser gets them from the public API.
 */
export default async function CatalogStaticPage() {
  "use cache";
  cacheLife({ revalidate: Infinity, expire: Infinity });
  const generatedAt = new Date().toISOString();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">InventoryWeb catalog</h1>
        <RenderBadge strategy="Jamstack" generatedAt={generatedAt} />
      </div>
      <PublicCatalog />
    </>
  );
}
