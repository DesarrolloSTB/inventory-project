import type { Metadata } from "next";
import { ProductCards } from "./product-cards";

export const metadata: Metadata = {
  title: "Chakra UI demo",
};

export default function ChakraLabPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Chakra UI: product cards</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Live data from GET /api/public/products, drawn with Chakra UI and our design tokens.
      </p>
      <ProductCards />
    </>
  );
}
