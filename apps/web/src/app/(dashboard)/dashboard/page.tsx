import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@inventory/ui";
import { requireRole } from "@/lib/authz";
import { LowStockList, MovementsChart, SummaryCards } from "@/modules/dashboard";
import { getInventorySummary, getLowStockProducts } from "@/modules/dashboard/server";

export const metadata: Metadata = { title: "Dashboard" };

/** Runs on the server in every request (SSR, ADR-0007), so the numbers are always fresh. */
async function Indicators() {
  await connection();
  await requireRole("ADMIN", "OPERATOR");
  const [summary, lowStock] = await Promise.all([getInventorySummary(), getLowStockProducts()]);

  return (
    <>
      <SummaryCards summary={summary} />
      <MovementsChart movements={summary.movements} />
      <LowStockList products={lowStock} />
    </>
  );
}

function LoadingIndicators() {
  return (
    <div role="status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((card) => (
        <Skeleton key={card} className="h-28 rounded-xl" />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold lg:text-2xl">Dashboard</h1>
      <Suspense fallback={<LoadingIndicators />}>
        <Indicators />
      </Suspense>
    </div>
  );
}
