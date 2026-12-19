"use client";

import { ProductsView } from "@/modules/products";

/**
 * S3 Products: the CSR route of ADR-0007. The server sends only the shell;
 * the list is loaded in the browser with TanStack Query (IP-30).
 */
export default function ProductsPage() {
  return <ProductsView />;
}
