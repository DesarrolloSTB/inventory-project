import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@inventory/ui";
import { MOCK_CATEGORIES, MOCK_SUPPLIERS } from "@/lib/mock-catalog";
import { ProductForm } from "@/modules/products";

export const metadata: Metadata = { title: "New product" };

/**
 * S4 product form (IP-31).
 * TODO(IP-38): load categories and suppliers from the database instead of the mock catalog.
 */
export default function NewProductPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="text-xl font-semibold lg:text-2xl">New product</h1>
      <Card>
        <CardHeader>
          <CardTitle>Product details</CardTitle>
          <CardDescription>
            Stock starts at 0. Register an IN movement to add the opening stock.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductForm categories={MOCK_CATEGORIES} suppliers={MOCK_SUPPLIERS} />
        </CardContent>
      </Card>
    </div>
  );
}
