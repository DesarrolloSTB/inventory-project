import { Card, CardContent, CardHeader, CardTitle } from "@inventory/ui";
import type { InventorySummary } from "../server/queries";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** The indicators of docs/bi/dashboard-indicators.md as cards (RF-06). */
export function SummaryCards({ summary }: { summary: InventorySummary }) {
  const today = summary.movements.at(-1);
  const cards = [
    ["Active products", summary.activeProducts],
    ["Inventory value", usd.format(summary.inventoryValue as Intl.StringNumericLiteral)],
    ["Low stock", summary.lowStockProducts],
    ["Movements today", today ? today.incoming + today.outgoing : 0],
  ] as const;

  return (
    <section aria-label="Indicators" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(([label, value]) => (
        <Card key={label}>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              <h2>{label}</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{value}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
