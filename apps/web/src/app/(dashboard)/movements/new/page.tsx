import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@inventory/ui";
import { productOptions } from "@/lib/mock-catalog";
import { MovementForm } from "@/modules/movements";

export const metadata: Metadata = { title: "New movement" };

/**
 * S5 movement form (IP-31).
 * TODO(IP-38): load active products from the database instead of the mock catalog.
 */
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
          <MovementForm products={productOptions()} />
        </CardContent>
      </Card>
    </div>
  );
}
