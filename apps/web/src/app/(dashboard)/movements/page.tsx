import type { Metadata } from "next";
import { MovementsView } from "@/modules/movements";

export const metadata: Metadata = { title: "Movements" };

/** S5 Movements: the list is loaded in the browser with TanStack Query (IP-54). */
export default function MovementsPage() {
  return <MovementsView />;
}
