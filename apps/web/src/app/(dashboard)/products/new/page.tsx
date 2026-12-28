import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@inventory/ui";
import { requirePageUser } from "@/lib/authz";
import { listCategories } from "@/modules/categories/server";
import { ProductForm } from "@/modules/products";
import { listSuppliers } from "@/modules/suppliers/server";

export const metadata: Metadata = { title: "New product" };

const FIRST_100 = { page: 1, pageSize: 100 };
const toOption = ({ id, name }: { id: string; name: string }) => ({ value: id, label: name });

/** The server reads the categories and suppliers in every request. */
async function Form() {
  const user = await requirePageUser();
  if (user.role !== "ADMIN") return <p role="alert">You do not have permission to see this page.</p>;
  const [categories, suppliers] = await Promise.all([listCategories(FIRST_100), listSuppliers(FIRST_100)]);
  return <ProductForm categories={categories.items.map(toOption)} suppliers={suppliers.items.map(toOption)} />;
}

/** S4 product form (IP-31). */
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
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <Form />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
