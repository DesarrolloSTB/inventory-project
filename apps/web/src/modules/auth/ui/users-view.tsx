"use client";

import { useState } from "react";
import { PlusIcon, RefreshCwIcon } from "lucide-react";
import type { User } from "@inventory/schemas";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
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
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useCurrentUser } from "@/components/layout/current-user";
import { errorMessage } from "@/lib/error-message";
import { useSaveUser, useUsers } from "../api";
import { UserForm } from "./user-form";

const PAGE_SIZE = 20;

/** S8 Users (docs/design/ui-ux.md): list, create, edit, change the role and deactivate. */
export function UsersView() {
  const currentUser = useCurrentUser();
  const [page, setPage] = useState(1);
  const { data, error, isPending, refetch } = useUsers(page, PAGE_SIZE);
  const save = useSaveUser();
  const [form, setForm] = useState<{ user?: User } | null>(null);
  const [deactivating, setDeactivating] = useState<User | null>(null);

  async function setActive(user: User, active: boolean) {
    try {
      await save.mutateAsync({ id: user.id, data: { active } });
      toast.success(`${user.name} is now ${active ? "active" : "inactive"}`);
      setDeactivating(null);
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  }

  function actionsOf(user: User) {
    return (
      <div className="flex gap-1 md:justify-end">
        <Button variant="ghost" size="sm" onClick={() => setForm({ user })}>
          Edit<span className="sr-only"> {user.name}</span>
        </Button>
        {/* Nobody can deactivate their own user; the API answers 409. */}
        {user.id === currentUser.id ? null : (
          <Button
            variant="ghost"
            size="sm"
            disabled={save.isPending}
            onClick={() => (user.active ? setDeactivating(user) : setActive(user, true))}
          >
            {user.active ? "Deactivate" : "Activate"}
            <span className="sr-only"> {user.name}</span>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">Users</h1>
        <Button onClick={() => setForm({})}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          New user
        </Button>
      </div>

      {isPending ? (
        <div role="status" className="flex flex-col gap-2">
          {[1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
          <span className="sr-only">Loading...</span>
        </div>
      ) : !data ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 p-6">
          <p className="font-medium">Could not load the users.</p>
          <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label="Users">
            {data.items.map((user) => (
              <li key={user.id} className="flex flex-col gap-1 rounded-xl border bg-card p-4 text-sm">
                <span className="flex justify-between gap-2 text-base font-medium">
                  {user.name}
                  <span className="text-sm font-normal">{user.role}</span>
                </span>
                <span className="break-all text-muted-foreground">{user.email}</span>
                <span>{user.active ? "Active" : "Inactive"}</span>
                {actionsOf(user)}
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden rounded-xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.role}</TableCell>
                    <TableCell>{user.active ? "Yes" : "No"}</TableCell>
                    <TableCell>{actionsOf(user)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {data.total > PAGE_SIZE ? (
            <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
              <span>
                Page {page} of {Math.ceil(data.total / PAGE_SIZE)}
              </span>
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page * PAGE_SIZE >= data.total}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}

      <Dialog open={form !== null} onOpenChange={(open) => (open ? null : setForm(null))}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form?.user ? `Edit ${form.user.name}` : "New user"}</DialogTitle>
            <DialogDescription>ADMIN manages everything. OPERATOR reads and registers movements.</DialogDescription>
          </DialogHeader>
          {form ? <UserForm user={form.user} onSaved={() => setForm(null)} onCancel={() => setForm(null)} /> : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deactivating !== null}
        title={`Deactivate ${deactivating?.name ?? "user"}?`}
        description="The user will not be able to sign in, and an open session stops working at once."
        confirmLabel="Deactivate"
        pendingLabel="Saving..."
        pending={save.isPending}
        onConfirm={() => (deactivating ? setActive(deactivating, false) : undefined)}
        onCancel={() => setDeactivating(null)}
      />
    </div>
  );
}
