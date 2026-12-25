import { beforeEach, describe, expect, it } from "vitest";
import { INITIAL_PRODUCT_FILTERS, useProductFiltersStore } from "../src/stores/product-filters-store";

describe("useProductFiltersStore", () => {
  beforeEach(() => {
    useProductFiltersStore.setState({ ...INITIAL_PRODUCT_FILTERS, resetSeq: 0 });
  });

  it("starts with empty filters and page 1", () => {
    expect(useProductFiltersStore.getState()).toMatchObject({
      q: "",
      categoryId: "",
      lowStock: false,
      page: 1,
    });
  });

  it("resets page to 1 when any filter changes", () => {
    const store = useProductFiltersStore;

    store.getState().setPage(3);
    store.getState().setQ("mouse");
    expect(store.getState()).toMatchObject({ q: "mouse", page: 1 });

    store.getState().setPage(4);
    store.getState().setCategoryId("cat-1");
    expect(store.getState()).toMatchObject({ categoryId: "cat-1", page: 1 });

    store.getState().setPage(2);
    store.getState().setLowStock(true);
    expect(store.getState()).toMatchObject({ lowStock: true, page: 1 });
  });

  it("updates page without clearing active filters and clamps below 1", () => {
    const store = useProductFiltersStore;
    store.getState().setQ("desk");
    store.getState().setLowStock(true);

    store.getState().setPage(5);
    expect(store.getState()).toMatchObject({ q: "desk", lowStock: true, page: 5 });

    store.getState().setPage(0);
    expect(store.getState().page).toBe(1);
  });

  it("resetFilters clears all filters, resets page to 1 and bumps resetSeq", () => {
    const store = useProductFiltersStore;
    store.getState().setQ("keyboard");
    store.getState().setCategoryId("cat-2");
    store.getState().setLowStock(true);
    store.getState().setPage(3);

    const beforeSeq = store.getState().resetSeq;
    store.getState().resetFilters();

    expect(store.getState()).toMatchObject({
      q: "",
      categoryId: "",
      lowStock: false,
      page: 1,
      resetSeq: beforeSeq + 1,
    });
  });

  it("does not configure persist middleware", () => {
    expect("persist" in useProductFiltersStore).toBe(false);
  });
});
