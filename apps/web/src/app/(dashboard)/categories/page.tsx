import type { Metadata } from "next";
import { CategoriesView } from "@/modules/categories";

export const metadata: Metadata = { title: "Categories" };

/** S6 Categories: the list is loaded in the browser with TanStack Query (IP-54). */
export default function CategoriesPage() {
  return <CategoriesView />;
}
