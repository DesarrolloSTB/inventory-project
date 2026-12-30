"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import type { MovementListItem } from "@inventory/schemas";
import {
  Button,
  cn,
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
import { ListError, ListSkeleton } from "@/components/crud/list-states";
import { PAGE_SIZE, Pager, usePage } from "@/components/crud/pager";
import { EmptyState } from "@/components/feedback/empty-state";
import { useMovementList } from "./api";
import { NewMovement } from "./new-movement";

/** Day/month/year and 24-hour time, in the time zone of the browser. */
const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "short", timeStyle: "short" });

/** IN and OUT are told apart by the word and the sign, not only by the color. */
function Quantity({ movement }: { movement: MovementListItem }) {
  const isIn = movement.type === "IN";
  return (
    <span className={cn("font-medium", isIn ? "text-success" : "text-destructive")}>
      {isIn ? "+" : "-"}
      {movement.quantity}
    </span>
  );
}

/** S5 Movements (docs/design/ui-ux.md): the history, newest first. Both roles register; nobody edits or deletes. */
export function MovementsView() {
  const { page, setPage, keepInRange } = usePage();
  const { data, error, isPending, refetch } = useMovementList(page, PAGE_SIZE);
  const [formOpen, setFormOpen] = useState(false);
  keepInRange(data?.total);

  const newButton = (
    <Button onClick={() => setFormOpen(true)}>
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      New movement
    </Button>
  );

  function closeAfterSaving() {
    setFormOpen(false);
    setPage(1); // the new movement is the first row
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">Movements</h1>
        {newButton}
      </div>

      {isPending ? (
        <ListSkeleton />
      ) : !data ? (
        <ListError title="Could not load the movements." error={error} onRetry={() => refetch()} />
      ) : data.total === 0 ? (
        <EmptyState title="There are no movements yet">{newButton}</EmptyState>
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label="Movements">
            {data.items.map((movement) => (
              <li key={movement.id} className="flex flex-col gap-1 rounded-xl border bg-card p-4 text-sm">
                <span className="flex justify-between gap-2 text-muted-foreground">
                  {dateTime.format(new Date(movement.createdAt))}
                  <span>
                    {movement.type} <Quantity movement={movement} />
                  </span>
                </span>
                <span className="text-base font-medium">{movement.product.name}</span>
                <span className="text-muted-foreground">
                  {movement.product.sku} · {movement.user.name}
                </span>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>User</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell>{dateTime.format(new Date(movement.createdAt))}</TableCell>
                    <TableCell>
                      {movement.product.name}{" "}
                      <span className="font-mono text-xs text-muted-foreground">{movement.product.sku}</span>
                    </TableCell>
                    <TableCell>{movement.type}</TableCell>
                    <TableCell className="text-right">
                      <Quantity movement={movement} />
                    </TableCell>
                    <TableCell>{movement.user.name}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pager page={page} total={data.total} onPageChange={setPage} />
        </>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New movement</DialogTitle>
            <DialogDescription>An OUT movement cannot leave the stock below zero.</DialogDescription>
          </DialogHeader>
          {formOpen ? <NewMovement onSaved={closeAfterSaving} onCancel={() => setFormOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
