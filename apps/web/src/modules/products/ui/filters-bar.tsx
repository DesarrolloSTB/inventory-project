"use client";

import { useEffect, useRef, useState } from "react";
import { Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@inventory/ui";
import { useProductFiltersStore } from "@/stores/product-filters-store";

const ALL_CATEGORIES = "__all__";
const SEARCH_DEBOUNCE_MS = 300;

type CategoryOption = {
  value: string;
  label: string;
};

export function FiltersBar({
  categories,
  categoriesLoading,
  isFetching,
}: {
  categories: CategoryOption[];
  categoriesLoading: boolean;
  isFetching: boolean;
}) {
  const q = useProductFiltersStore((s) => s.q);
  const categoryId = useProductFiltersStore((s) => s.categoryId);
  const lowStock = useProductFiltersStore((s) => s.lowStock);
  const setQ = useProductFiltersStore((s) => s.setQ);
  const setCategoryId = useProductFiltersStore((s) => s.setCategoryId);
  const setLowStock = useProductFiltersStore((s) => s.setLowStock);

  const [searchInput, setSearchInput] = useState(q);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelPendingSearch() {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  }

  useEffect(() => {
    const unsubscribe = useProductFiltersStore.subscribe((state, prevState) => {
      if (state.q !== prevState.q || state.resetSeq !== prevState.resetSeq) {
        cancelPendingSearch();
        setSearchInput(state.q);
      }
    });
    return () => {
      unsubscribe();
      cancelPendingSearch();
    };
  }, []);

  function handleSearchChange(value: string) {
    setSearchInput(value);
    cancelPendingSearch();
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      setQ(value);
    }, SEARCH_DEBOUNCE_MS);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Input
        type="search"
        aria-label="Search name or SKU"
        placeholder="Search name or SKU"
        value={searchInput}
        onChange={(event) => handleSearchChange(event.target.value)}
        className="sm:max-w-xs"
      />
      <Select
        items={[{ value: ALL_CATEGORIES, label: "All categories" }, ...categories]}
        value={categoryId || ALL_CATEGORIES}
        onValueChange={(value) =>
          setCategoryId(!value || value === ALL_CATEGORIES ? "" : String(value))
        }
        disabled={categoriesLoading}
      >
        <SelectTrigger aria-label="Category" className="sm:w-48">
          <SelectValue placeholder="All categories" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
          {categories.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-0">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={lowStock}
          onChange={(event) => setLowStock(event.target.checked)}
        />
        Low stock only
      </label>
      {isFetching ? (
        <span role="status" className="text-xs text-muted-foreground sm:ml-auto">
          Updating...
        </span>
      ) : null}
    </div>
  );
}
