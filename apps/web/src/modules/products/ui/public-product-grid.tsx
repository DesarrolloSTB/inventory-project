import type { Page } from "@inventory/schemas";
import type { PublicProduct } from "../api";

/** Cards of the public catalog. `/catalog` draws them on the server and `/catalog-static` in the browser. */
export function PublicProductGrid({ products }: { products: Page<PublicProduct> }) {
  const { items, total } = products;
  if (items.length === 0) return <p className="text-muted-foreground">There are no active products yet.</p>;

  return (
    <>
      <ul aria-label="Products" className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {items.map((product) => (
          <li key={product.id} className="flex flex-col gap-1 rounded-xl border bg-card p-4">
            <h2 className="font-medium">{product.name}</h2>
            <p className="font-mono text-xs text-muted-foreground">{product.sku}</p>
            <p className="mt-auto flex items-baseline justify-between gap-2 pt-2">
              <span className="text-lg font-semibold">${product.price}</span>
              <span className="text-sm text-muted-foreground">In stock: {product.stock}</span>
            </p>
          </li>
        ))}
      </ul>
      {total > items.length ? (
        <p className="text-sm text-muted-foreground">
          Showing the first {items.length} of {total} products.
        </p>
      ) : null}
    </>
  );
}
