import { prisma } from "@inventory/db";

export type InventorySummary = {
  activeProducts: number;
  /** Decimal text in USD, never a float. */
  inventoryValue: string;
  lowStockProducts: number;
  movements: { date: string; incoming: number; outgoing: number }[];
};

/** The four indicators of docs/bi/dashboard-indicators.md. The database does the math. */
export async function getInventorySummary(now = new Date()): Promise<InventorySummary> {
  const [products, movements] = await Promise.all([
    prisma.$queryRaw<Omit<InventorySummary, "movements">[]>`
      SELECT count(*)::int AS "activeProducts",
             coalesce(sum(price * stock), 0)::numeric(30, 2)::text AS "inventoryValue",
             (count(*) FILTER (WHERE stock <= "minStock"))::int AS "lowStockProducts"
      FROM "Product"
      WHERE active`,
    // One row per local day, also when it has no movements. createdAt is saved in UTC.
    prisma.$queryRaw<InventorySummary["movements"]>`
      WITH today AS (
        SELECT (${now.toISOString()}::timestamptz AT TIME ZONE 'America/Guayaquil')::date AS date
      ), days AS (
        SELECT today.date - n AS date FROM today, generate_series(0, 6) AS n
      )
      SELECT days.date::text AS date,
             (count(m.id) FILTER (WHERE m.type = 'IN'))::int AS incoming,
             (count(m.id) FILTER (WHERE m.type = 'OUT'))::int AS outgoing
      FROM days
      LEFT JOIN "Movement" m
        ON m."createdAt" >= days.date::timestamp AT TIME ZONE 'America/Guayaquil' AT TIME ZONE 'UTC'
       AND m."createdAt" < (days.date + 1)::timestamp AT TIME ZONE 'America/Guayaquil' AT TIME ZONE 'UTC'
      GROUP BY days.date
      ORDER BY days.date`,
  ]);
  return { ...products[0], movements };
}

export type LowStockProduct = { id: string; sku: string; name: string; stock: number; minStock: number };

/** The active products with the least stock, for the list under the chart. */
export async function getLowStockProducts(take = 5): Promise<LowStockProduct[]> {
  return prisma.product.findMany({
    where: { active: true, stock: { lte: prisma.product.fields.minStock } },
    select: { id: true, sku: true, name: true, stock: true, minStock: true },
    orderBy: [{ stock: "asc" }, { sku: "asc" }],
    take,
  });
}
