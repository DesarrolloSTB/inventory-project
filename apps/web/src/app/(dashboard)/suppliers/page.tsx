import type { Metadata } from "next";
import { SuppliersView } from "@/modules/suppliers";

export const metadata: Metadata = { title: "Suppliers" };

/** S7 Suppliers: the list is loaded in the browser with TanStack Query (IP-54). */
export default function SuppliersPage() {
  return <SuppliersView />;
}
