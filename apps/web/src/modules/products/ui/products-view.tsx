"use client";

import { useEffect, useMemo, useState } from "react";
import { PencilIcon, PlusIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
} from "@inventory/ui";
import type { ProductInput } from "@inventory/schemas";
import { canManageProducts, useCurrentUser } from "@/components/layout/current-user";
import { ApiError } from "@/lib/api-client";
import { MOCK_SUPPLIERS } from "@/lib/mock-catalog";
import { useProductFiltersStore } from "@/stores/product-filters-store";
import {
  useCategories,
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  useUpdateProduct,
  type Product,
  type ProductListParams,
} from "../api";
import { FiltersBar } from "./filters-bar";
import { Pagination } from "./pagination";
import { ProductForm } from "./product-form";

const PAGE_SIZE = 20;

/** The form edits only the input fields; stock changes only with movements. */
function toFormValues(product: Product): ProductInput {
  return {
    sku: product.sku,
    name: product.name,
    price: product.price,
    minStock: product.minStock,
    categoryId: product.categoryId,
    supplierId: product.supplierId,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

function LowStockBadge() {
  return (
    <span className="inline-flex items-center rounded-sm bg-warning px-1.5 py-0.5 text-xs font-medium text-warning-foreground">
      LOW STOCK
    </span>
  );
}

/**
 * S3 Products (docs/design/ui-ux.md): CSR route of ADR-0007.
 * The list and the categories come from TanStack Query (ADR-0005). Create,
 * edit and delete invalidate ["products"], so the list refreshes without a reload.
 */
export function ProductsView() {
  const user = useCurrentUser();
  const isAdmin = canManageProducts(user.role);

  const q = useProductFiltersStore((s) => s.q);
  const categoryId = useProductFiltersStore((s) => s.categoryId);
  const lowStock = useProductFiltersStore((s) => s.lowStock);
  const page = useProductFiltersStore((s) => s.page);
  const setPage = useProductFiltersStore((s) => s.setPage);
  const resetFilters = useProductFiltersStore((s) => s.resetFilters);

  const params: ProductListParams = {
    page,
    pageSize: PAGE_SIZE,
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(lowStock ? { lowStock: true } : {}),
  };
  const hasFilters = Boolean(q.trim() || categoryId || lowStock);

  const products = useProducts(params);
  const categories = useCategories();

  const categoryOptions = useMemo(
    () => (categories.data?.items ?? []).map((c) => ({ value: c.id, label: c.name })),
    [categories.data],
  );
  const categoryName = (id: string) => categories.data?.items.find((c) => c.id === id)?.name ?? "—";

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success(`Product ${deleting.sku} deleted`);
      setDeleting(null);
    } catch (error) {
      toast.error(
        error instanceof ApiError && error.status === 409
          ? "This product has movements and cannot be deleted. Deactivate it instead."
          : errorMessage(error),
      );
    }
  }

  const data = products.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

  useEffect(() => {
    if (data && !products.isPlaceholderData && page > lastPage) {
      setPage(lastPage);
    }
  }, [data, products.isPlaceholderData, page, lastPage, setPage]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold lg:text-2xl">Products</h1>
          <span
            className="rounded-sm border px-1.5 py-0.5 text-xs text-muted-foreground"
            title="Client-side rendering: the list is loaded in the browser with TanStack Query"
          >
            CSR
          </span>
        </div>
        {isAdmin ? (
          <Button onClick={openCreate}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            New product
          </Button>
        ) : null}
      </div>

      {/* Filters (RF-05) */}
      <FiltersBar
        categories={categoryOptions}
        categoriesLoading={categories.isPending}
        isFetching={products.isFetching && !products.isPending}
      />

      {products.isPending ? (
        <ProductsSkeleton />
      ) : products.isError && !data ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-6"
        >
          <p className="font-medium">Could not load the products.</p>
          <p className="text-sm text-muted-foreground">{errorMessage(products.error)}</p>
          <Button variant="outline" onClick={() => products.refetch()}>
            <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">
            {hasFilters ? "No products match your filters" : "There are no products yet"}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={resetFilters}>
              Clear filters
            </Button>
          ) : isAdmin ? (
            <Button onClick={openCreate}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              New product
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label="Products">
            {items.map((product) => (
              <li key={product.id} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium">{product.name}</span>
                  {product.stock <= product.minStock ? <LowStockBadge /> : null}
                </div>
                <span className="text-sm text-muted-foreground">
                  {product.sku} · {categoryName(product.categoryId)}
                </span>
                <span className="text-sm">
                  ${product.price} · Stock {product.stock} / Min {product.minStock}
                </span>
                {isAdmin ? (
                  <RowActions product={product} onEdit={openEdit} onDelete={setDeleting} />
                ) : null}
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden rounded-xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Min</TableHead>
                  {isAdmin ? (
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell>{categoryName(product.categoryId)}</TableCell>
                    <TableCell className="text-right">${product.price}</TableCell>
                    <TableCell className="text-right">
                      <span className="inline-flex items-center gap-2">
                        {product.stock <= product.minStock ? <LowStockBadge /> : null}
                        {product.stock}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">{product.minStock}</TableCell>
                    {isAdmin ? (
                      <TableCell className="text-right">
                        <RowActions product={product} onEdit={openEdit} onDelete={setDeleting} />
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination total={total} pageSize={PAGE_SIZE} />
        </>
      )}

      {/* Create / edit (S4): the IP-31 form, sent through the mutations */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.sku}` : "New product"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Stock changes only with movements."
                : "Stock starts at 0. Register an IN movement to add the opening stock."}
            </DialogDescription>
          </DialogHeader>
          {formOpen ? (
            <ProductForm
              key={editing?.id ?? "new"}
              categories={categoryOptions}
              // TODO(IP-38): load suppliers with a ["suppliers"] query.
              suppliers={MOCK_SUPPLIERS}
              defaultValues={editing ? toFormValues(editing) : undefined}
              submit={
                editing
                  ? (values) => updateMutation.mutateAsync({ id: editing.id, patch: values })
                  : (values) => createMutation.mutateAsync(values)
              }
              submitLabel={editing ? "Save changes" : "Create product"}
              onSaved={() => setFormOpen(false)}
              onCancel={() => setFormOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={deleting !== null} onOpenChange={(open) => (open ? null : setDeleting(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.sku}?</DialogTitle>
            <DialogDescription>
              {deleting?.name} will be removed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleting(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RowActions({
  product,
  onEdit,
  onDelete,
}: {
  product: Product;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="sm" onClick={() => onEdit(product)}>
        <PencilIcon data-icon="inline-start" aria-hidden="true" />
        Edit
        <span className="sr-only"> {product.sku}</span>
      </Button>
      <Button variant="ghost" size="sm" onClick={() => onDelete(product)}>
        <Trash2Icon data-icon="inline-start" aria-hidden="true" />
        Delete
        <span className="sr-only"> {product.sku}</span>
      </Button>
    </div>
  );
}

function ProductsSkeleton() {
  return (
    <div role="status" aria-label="Loading products" className="flex flex-col gap-2">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}
