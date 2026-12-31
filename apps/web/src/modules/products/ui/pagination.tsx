"use client";

import { Button } from "@inventory/ui";
import { useProductFiltersStore } from "@/stores/product-filters-store";

export function Pagination({ total, pageSize }: { total: number; pageSize: number }) {
  const page = useProductFiltersStore((s) => s.page);
  const setPage = useProductFiltersStore((s) => s.setPage);

  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const firstShown = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastShown = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>
        Showing {firstShown}-{lastShown} of {total}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Prev
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= lastPage}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
