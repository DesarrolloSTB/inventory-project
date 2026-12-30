"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import type { CategoryListItem } from "@inventory/schemas";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@inventory/ui";
import { DeleteDialog } from "@/components/crud/delete-dialog";
import { ListError, ListSkeleton } from "@/components/crud/list-states";
import { PAGE_SIZE, Pager, usePage } from "@/components/crud/pager";
import { RowActions } from "@/components/crud/row-actions";
import { EmptyState } from "@/components/feedback/empty-state";
import { useCurrentUser } from "@/components/layout/current-user";
import { useCategoryList, useDeleteCategory } from "./api";
import { CategoryForm } from "./category-form";

/** S6 Categories (docs/design/ui-ux.md). OPERATOR only reads; the API checks the role again. */
export function CategoriesView() {
  const isAdmin = useCurrentUser().role === "ADMIN";
  const { page, setPage, keepInRange } = usePage();
  const { data, error, isPending, refetch } = useCategoryList(page, PAGE_SIZE);
  const deletion = useDeleteCategory();
  const [form, setForm] = useState<{ category?: CategoryListItem } | null>(null);
  const [deleting, setDeleting] = useState<CategoryListItem | null>(null);
  keepInRange(data?.total);

  const newButton = isAdmin ? (
    <Button onClick={() => setForm({})}>
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      New category
    </Button>
  ) : null;

  function actionsOf(category: CategoryListItem) {
    return (
      <RowActions
        name={category.name}
        onEdit={() => setForm({ category })}
        onDelete={() => setDeleting(category)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">Categories</h1>
        {newButton}
      </div>

      {isPending ? (
        <ListSkeleton />
      ) : !data ? (
        <ListError title="Could not load the categories." error={error} onRetry={() => refetch()} />
      ) : data.total === 0 ? (
        <EmptyState title="There are no categories yet">{newButton}</EmptyState>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">Products</TableHead>
                  {isAdmin ? (
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium whitespace-normal">{category.name}</TableCell>
                    <TableCell className="text-right">{category.productCount}</TableCell>
                    {isAdmin ? <TableCell className="px-0">{actionsOf(category)}</TableCell> : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pager page={page} total={data.total} onPageChange={setPage} />
        </>
      )}

      <Dialog open={form !== null} onOpenChange={(open) => (open ? null : setForm(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form?.category ? `Edit ${form.category.name}` : "New category"}</DialogTitle>
            <DialogDescription>Categories group the products. Each name is unique.</DialogDescription>
          </DialogHeader>
          {form ? (
            <CategoryForm category={form.category} onSaved={() => setForm(null)} onCancel={() => setForm(null)} />
          ) : null}
        </DialogContent>
      </Dialog>

      <DeleteDialog
        item={deleting}
        mutation={deletion}
        conflictMessage="This category has products and cannot be deleted. Move them to another category first."
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
