"use client";

import { useState } from "react";
import { Button } from "@inventory/ui";

export const PAGE_SIZE = 20;

/**
 * Page number of a list. When the last row of the last page is deleted, that
 * page no longer exists, so it goes back to the new last one.
 */
export function usePage() {
  const [page, setPage] = useState(1);
  function keepInRange(total: number | undefined) {
    if (total === undefined) return;
    const last = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > last) setPage(last);
  }
  return { page, setPage, keepInRange };
}

type PagerProps = { page: number; total: number; onPageChange: (page: number) => void };

/** "Showing 1-20 of 45" with Prev and Next. */
export function Pager({ page, total, onPageChange }: PagerProps) {
  const last = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>
        Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, total)} of {total}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Prev
        </Button>
        <Button variant="outline" size="sm" disabled={page >= last} onClick={() => onPageChange(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}
