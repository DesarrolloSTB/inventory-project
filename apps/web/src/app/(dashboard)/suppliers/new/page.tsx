import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@inventory/ui";
import { SupplierForm } from "@/modules/suppliers";

export const metadata: Metadata = { title: "New supplier" };

/** S7 supplier form (IP-32). */
export default function NewSupplierPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="text-xl font-semibold lg:text-2xl">New supplier</h1>
      <Card>
        <CardHeader>
          <CardTitle>Supplier details</CardTitle>
        </CardHeader>
        <CardContent>
          <SupplierForm />
        </CardContent>
      </Card>
    </div>
  );
}
