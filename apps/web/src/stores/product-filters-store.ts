import { create } from "zustand";
import type { AiSearchFilters } from "@inventory/schemas";

/**
 * Client-only product filter and pagination state (ADR-0005).
 * Never persisted and never stores server data.
 */
export type ProductFiltersState = {
  q: string;
  categoryId: string;
  lowStock: boolean;
  page: number;
  /** Incremented by `resetFilters` so UI inputs can cancel pending debounces even when `q` is still empty. */
  resetSeq: number;
  setQ: (q: string) => void;
  setCategoryId: (categoryId: string) => void;
  setLowStock: (lowStock: boolean) => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
  /** Replaces every filter at once, with the answer of the smart search (IP-49). */
  applyFilters: (filters: AiSearchFilters) => void;
};

export const INITIAL_PRODUCT_FILTERS = {
  q: "",
  categoryId: "",
  lowStock: false,
  page: 1,
} as const;

export const useProductFiltersStore = create<ProductFiltersState>()((set) => ({
  ...INITIAL_PRODUCT_FILTERS,
  resetSeq: 0,
  setQ: (q) => set({ q, page: 1 }),
  setCategoryId: (categoryId) => set({ categoryId, page: 1 }),
  setLowStock: (lowStock) => set({ lowStock, page: 1 }),
  setPage: (page) => set({ page: Math.max(1, page) }),
  resetFilters: () =>
    set((state) => ({
      ...INITIAL_PRODUCT_FILTERS,
      resetSeq: state.resetSeq + 1,
    })),
  applyFilters: ({ q, categoryId, lowStock }) =>
    set((state) => ({ q, categoryId, lowStock, page: 1, resetSeq: state.resetSeq + 1 })),
}));
