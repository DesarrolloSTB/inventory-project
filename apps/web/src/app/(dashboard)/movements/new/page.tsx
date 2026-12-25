import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@inventory/ui";
import { requireRole } from "@/lib/authz";
import { MovementForm } from "@/modules/movements";
import { listProductOptions } from "@/modules/products/server";

export const metadata: Metadata = { title: "New movement" };

/** The server reads the active products and their stock in every request. */
async function Form() {
  await connection();
  await requireRole("ADMIN", "OPERATOR");
  const products = await listProductOptions();
  return (
    <MovementForm
      products={products.map(({ id, sku, name, stock }) => ({ value: id, label: `${sku} · ${name} (stock ${stock})` }))}
    />
  );
}

/** S5 movement form (IP-31). */
export default function NewMovementPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="text-xl font-semibold lg:text-2xl">New movement</h1>
      <Card>
        <CardHeader>
          <CardTitle>Stock movement</CardTitle>
          <CardDescription>An OUT movement cannot leave the stock below zero.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <Form />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
