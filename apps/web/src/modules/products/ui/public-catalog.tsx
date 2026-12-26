"use client";

import { RefreshCwIcon } from "lucide-react";
import { Button, Skeleton } from "@inventory/ui";
import { GeneratedTime } from "@/components/render-badge";
import { errorMessage } from "@/lib/error-message";
import { usePublicProducts } from "../api";
import { PublicProductGrid } from "./public-product-grid";

/** Browser part of `/catalog-static` (Jamstack): the page is static and the data comes from the public API. */
export function PublicCatalog() {
  const { data, dataUpdatedAt, error, isPending, refetch } = usePublicProducts();

  if (isPending) {
    return (
      <div role="status" className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
        <span className="sr-only">Loading...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-6"
      >
        <p className="font-medium">Could not load the products.</p>
        <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Data loaded in the browser: <GeneratedTime value={new Date(dataUpdatedAt).toISOString()} />
      </p>
      <PublicProductGrid products={data} />
    </>
  );
}
