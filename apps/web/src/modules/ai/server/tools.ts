import { z } from "zod";
import { listCategories } from "@/modules/categories/server";
import { getInventorySummary, getLowStockProducts } from "@/modules/dashboard/server";
import { listMovements } from "@/modules/movements/server";
import { listProducts, listPublicProducts } from "@/modules/products/server";
import { listSuppliers } from "@/modules/suppliers/server";

const PAGE_SIZE = 20;
const noInput = z.strictObject({});
const pageInput = z.strictObject({ page: z.number().int().min(1).max(1000).default(1) });

export type ToolMap = Record<string, { description: string; input: z.ZodType; run: (args: unknown) => Promise<unknown> }>;

function tool<T extends z.ZodType>(description: string, input: T, run: (args: z.output<T>) => Promise<unknown>) {
  return { description, input, run: async (args: unknown) => run(input.parse(args)) };
}

/**
 * Everything the assistant can do. These are its permissions: only add queries
 * that read, and return only the fields that can leave our server (they go to
 * Groq). No users, no contact data of suppliers, no reasons of movements.
 */
const TOOLS: ToolMap = {
  listProducts: tool(
    `Search products, ${PAGE_SIZE} per page. "total" counts every match. Prices are in USD.`,
    pageInput.extend({
      q: z.string().trim().max(200).optional().describe("Part of the name or SKU, in English and singular"),
      category: z.string().optional().describe("Name of a category"),
      lowStock: z.boolean().optional().describe("True for only the products at or under their minimum stock"),
    }),
    async ({ category, ...query }) => {
      let categoryId: string | undefined;
      if (category) {
        const { items } = await listCategories({ page: 1, pageSize: 100 });
        categoryId = items.find(({ name }) => name.toLowerCase() === category.toLowerCase())?.id;
        if (!categoryId) return { error: "Category not found", categories: items.map(({ name }) => name) };
      }
      const { items, page, total } = await listProducts({ ...query, categoryId, pageSize: PAGE_SIZE });
      return {
        items: items.map(({ sku, name, price, stock, minStock, active }) => ({ sku, name, price, stock, minStock, active })),
        page,
        total,
      };
    },
  ),
  listCategories: tool("List the categories and how many products each one has", pageInput, async ({ page }) => {
    const { items, total } = await listCategories({ page, pageSize: PAGE_SIZE });
    return { items: items.map(({ name, productCount }) => ({ name, productCount })), page, total };
  }),
  listSuppliers: tool("List the names of the suppliers", pageInput, async ({ page }) => {
    const { items, total } = await listSuppliers({ page, pageSize: PAGE_SIZE });
    return { items: items.map(({ name }) => ({ name })), page, total };
  }),
  listMovements: tool("List the stock movements (IN or OUT), newest first", pageInput, async ({ page }) => {
    const { items, total } = await listMovements({ page, pageSize: PAGE_SIZE });
    return {
      items: items.map(({ product, type, quantity, createdAt }) => ({
        sku: product.sku,
        product: product.name,
        type,
        quantity,
        createdAt,
      })),
      page,
      total,
    };
  }),
  getInventorySummary: tool(
    "Totals: active products, value of the inventory in USD, products with low stock, and movements per day of the last 7 days",
    noInput,
    () => getInventorySummary(),
  ),
  getLowStockProducts: tool(
    `The ${PAGE_SIZE} active products with the least stock, at or under their minimum`,
    noInput,
    async () =>
      (await getLowStockProducts(PAGE_SIZE)).map(({ sku, name, stock, minStock }) => ({ sku, name, stock, minStock })),
  ),
};

/** Public catalog toolset: active products with public fields only (no minStock, suppliers or movements). */
export const PUBLIC_TOOLS: ToolMap = {
  listPublicProducts: tool(
    `Search active products in the public catalog, ${PAGE_SIZE} per page. Prices are in USD.`,
    pageInput.extend({
      search: z.string().trim().max(200).optional().describe("Part of the product name or SKU"),
    }),
    async ({ page, search }) => {
      const { items, total } = await listPublicProducts({ page, pageSize: PAGE_SIZE, q: search });
      return {
        items: items.map(({ sku, name, price, stock }) => ({ sku, name, price, stock })),
        page,
        total,
      };
    },
  ),
};

function definitionsFor(tools: ToolMap) {
  return Object.entries(tools).map(([name, { description, input }]) => ({
    type: "function",
    function: { name, description, parameters: z.toJSONSchema(input, { io: "input" }) },
  }));
}

/** The list that the model receives. */
export const toolDefinitions = definitionsFor(TOOLS);
export const publicToolDefinitions = definitionsFor(PUBLIC_TOOLS);

/** Runs a query that the model asked for. A mistake of the model goes back to it; a database error is thrown. */
export async function runTool(name: string, args: string, tools: ToolMap = TOOLS): Promise<unknown> {
  if (!Object.hasOwn(tools, name)) return { error: "Unknown tool" };
  try {
    return await tools[name].run(JSON.parse(args || "{}"));
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof z.ZodError) return { error: "The arguments are not valid" };
    throw error;
  }
}
