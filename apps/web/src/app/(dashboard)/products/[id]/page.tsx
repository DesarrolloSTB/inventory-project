import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@inventory/ui";
import { getExchangeRate } from "@/lib/exchange-rate";
import { ProductDetail } from "@/modules/products";

export const metadata: Metadata = { title: "Product" };

/** The server asks for the rate (SOAP) and does not wait for it: the product shows first. */
async function Product({ params }: Pick<PageProps<"/products/[id]">, "params">) {
  const { id } = await params;
  return <ProductDetail id={id} eurRate={getExchangeRate("USD", "EUR")} />;
}

/** Product detail, with the price also in euros (IP-43). */
export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full max-w-3xl" />}>
      <Product params={params} />
    </Suspense>
  );
}
