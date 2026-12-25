import type { Metadata } from "next";
import { SupplierTable } from "./supplier-table";

export const metadata: Metadata = {
  title: "Material UI demo",
};

export default function MuiLabPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Material UI: supplier table</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Live data from GET /api/suppliers, drawn with Material UI and our design tokens.
      </p>
      <SupplierTable />
    </>
  );
}
