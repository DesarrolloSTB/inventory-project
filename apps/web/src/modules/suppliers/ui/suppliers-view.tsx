"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import type { Supplier } from "@inventory/schemas";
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
import { useDeleteSupplier, useSupplierList } from "./api";
import { SupplierForm } from "./supplier-form";

/** S7 Suppliers (docs/design/ui-ux.md). OPERATOR only reads; the API checks the role again. */
export function SuppliersView() {
  const isAdmin = useCurrentUser().role === "ADMIN";
  const { page, setPage, keepInRange } = usePage();
  const { data, error, isPending, refetch } = useSupplierList(page, PAGE_SIZE);
  const deletion = useDeleteSupplier();
  const [form, setForm] = useState<{ supplier?: Supplier } | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);
  keepInRange(data?.total);

  const newButton = isAdmin ? (
    <Button onClick={() => setForm({})}>
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      New supplier
    </Button>
  ) : null;

  function actionsOf(supplier: Supplier) {
    return (
      <RowActions
        name={supplier.name}
        onEdit={() => setForm({ supplier })}
        onDelete={() => setDeleting(supplier)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">Suppliers</h1>
        {newButton}
      </div>

      {isPending ? (
        <ListSkeleton />
      ) : !data ? (
        <ListError title="Could not load the suppliers." error={error} onRetry={() => refetch()} />
      ) : data.total === 0 ? (
        <EmptyState title="There are no suppliers yet">{newButton}</EmptyState>
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label="Suppliers">
            {data.items.map((supplier) => (
              <li key={supplier.id} className="flex flex-col gap-1 rounded-xl border bg-card p-4 text-sm">
                <span className="text-base font-medium">{supplier.name}</span>
                {supplier.email ? <span className="break-all">{supplier.email}</span> : null}
                {supplier.phone ? <span>{supplier.phone}</span> : null}
                {supplier.ruc ? <span className="text-muted-foreground">RUC {supplier.ruc}</span> : null}
                {isAdmin ? actionsOf(supplier) : null}
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>RUC</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  {isAdmin ? (
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell className="font-medium">{supplier.name}</TableCell>
                    <TableCell>{supplier.ruc ?? "—"}</TableCell>
                    <TableCell>{supplier.email ?? "—"}</TableCell>
                    <TableCell>{supplier.phone ?? "—"}</TableCell>
                    {isAdmin ? <TableCell>{actionsOf(supplier)}</TableCell> : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pager page={page} total={data.total} onPageChange={setPage} />
        </>
      )}

      <Dialog open={form !== null} onOpenChange={(open) => (open ? null : setForm(null))}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form?.supplier ? `Edit ${form.supplier.name}` : "New supplier"}</DialogTitle>
            <DialogDescription>Only the name is required.</DialogDescription>
          </DialogHeader>
          {form ? (
            <SupplierForm supplier={form.supplier} onSaved={() => setForm(null)} onCancel={() => setForm(null)} />
          ) : null}
        </DialogContent>
      </Dialog>

      <DeleteDialog
        item={deleting}
        mutation={deletion}
        conflictMessage="This supplier has products and cannot be deleted. Assign them to another supplier first."
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
