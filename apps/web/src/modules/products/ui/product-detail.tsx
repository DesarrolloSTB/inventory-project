"use client";

import Link from "next/link";
import { Suspense, use, type ReactNode } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@inventory/ui";
import { errorMessage } from "@/lib/error-message";
import { useCategories, useProduct } from "../api";
import { LowStockBadge } from "./low-stock-badge";

const eur = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });

/** `eurRate`: euros for 1 USD, or null when the SOAP service does not answer. */
function PriceInEuros({ price, eurRate }: { price: string; eurRate: Promise<number | null> }) {
  const rate = use(eurRate);
  if (rate === null) {
    return <span className="text-muted-foreground">Not available right now</span>;
  }
  return (
    <>
      {eur.format(Number(price) * rate)}{" "}
      <span className="text-muted-foreground">(1 USD = {rate} EUR)</span>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-base">{children}</dd>
    </div>
  );
}

export function ProductDetail({ id, eurRate }: { id: string; eurRate: Promise<number | null> }) {
  const product = useProduct(id);
  const categories = useCategories();

  if (product.isPending) {
    return (
      <div role="status">
        <Skeleton className="h-64 w-full max-w-3xl" />
        <span className="sr-only">Loading...</span>
      </div>
    );
  }

  if (!product.data) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">Could not load the product</h1>
        <p className="text-muted-foreground">{errorMessage(product.error)}</p>
        <Button variant="outline" onClick={() => product.refetch()}>
          Retry
        </Button>
        <BackLink />
      </div>
    );
  }

  const { sku, name, price, stock, minStock, categoryId } = product.data;
  const category = categories.data?.items.find((c) => c.id === categoryId);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <div>
        <BackLink />
        <h1 className="text-xl font-semibold lg:text-2xl">{name}</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Product details</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Price">${price}</Field>
            <Field label="Price in euros">
              <Suspense fallback={<Skeleton className="h-6 w-32" />}>
                <PriceInEuros price={price} eurRate={eurRate} />
              </Suspense>
            </Field>
            <Field label="SKU">{sku}</Field>
            <Field label="Category">{category?.name ?? "—"}</Field>
            <Field label="Stock">
              {stock} {stock <= minStock ? <LowStockBadge /> : null}
            </Field>
            <Field label="Minimum stock">{minStock}</Field>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/products"
      className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4"
    >
      Back to products
    </Link>
  );
}
