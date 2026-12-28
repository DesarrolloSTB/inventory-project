"use client";

import { ListError, ListSkeleton } from "@/components/crud/list-states";
import { useActiveProducts } from "./api";
import { MovementForm } from "./movement-form";

/** The movement form with the active products of the database and their stock. */
export function NewMovement({ onSaved, onCancel }: { onSaved?: () => void; onCancel?: () => void }) {
  const { data, error, isPending, refetch } = useActiveProducts();

  if (isPending) return <ListSkeleton />;
  if (!data) return <ListError title="Could not load the products." error={error} onRetry={() => refetch()} />;

  const options = data.map((p) => ({ value: p.id, label: `${p.sku} · ${p.name} (stock ${p.stock})` }));
  return <MovementForm products={options} onSaved={onSaved} onCancel={onCancel} />;
}
