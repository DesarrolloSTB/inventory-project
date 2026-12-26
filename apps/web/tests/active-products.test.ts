import { afterEach, describe, expect, it, vi } from "vitest";
import { listActiveProducts } from "../src/modules/movements/ui/api";

afterEach(() => vi.unstubAllGlobals());

describe("listActiveProducts", () => {
  it("reads every page and leaves out the inactive products", async () => {
    const all = Array.from({ length: 150 }, (_, i) => ({ id: `p${i}`, active: i !== 149 }));
    const fetchFn = vi.fn(async (url: string) => {
      const page = Number(new URL(url, "http://test").searchParams.get("page"));
      return Response.json({ items: all.slice((page - 1) * 100, page * 100), page, pageSize: 100, total: 150 });
    });
    vi.stubGlobal("fetch", fetchFn);

    const products = await listActiveProducts();

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(products).toHaveLength(149);
  });
});
