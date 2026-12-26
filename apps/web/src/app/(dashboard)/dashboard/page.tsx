import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@inventory/ui";
import { RenderBadge } from "@/components/render-badge";
import { requirePageUser } from "@/lib/authz";
import { LowStockList, MovementsChart, SummaryCards } from "@/modules/dashboard";
import { getInventorySummary, getLowStockProducts } from "@/modules/dashboard/server";

export const metadata: Metadata = { title: "Dashboard" };

/** The time changes in every reload: this is the evidence of SSR. */
async function RequestTime() {
  await connection();
  return <RenderBadge strategy="SSR" generatedAt={new Date().toISOString()} />;
}

/** Runs on the server in every request (SSR, ADR-0007), so the numbers are always fresh. */
async function Indicators() {
  await connection();
  await requirePageUser();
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">Dashboard</h1>
        <Suspense fallback={<RenderBadge strategy="SSR" />}>
          <RequestTime />
        </Suspense>
      </div>
      <Suspense fallback={<LoadingIndicators />}>
        <Indicators />
      </Suspense>
    </div>
  );
}
