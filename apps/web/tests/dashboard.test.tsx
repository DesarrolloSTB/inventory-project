import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LowStockList, MovementsChart, SummaryCards } from "@/modules/dashboard";

const movements = [
  { date: "2026-12-01", incoming: 0, outgoing: 0 },
  { date: "2026-12-02", incoming: 2, outgoing: 1 },
];

describe("dashboard (RF-06)", () => {
  it("shows the four indicators, with money in USD", () => {
    const html = renderToStaticMarkup(
      <SummaryCards summary={{ activeProducts: 20, inventoryValue: "5003.40", lowStockProducts: 4, movements }} />,
    );
    const values = [...html.matchAll(/<p [^>]*>([^<]*)/g)].map((match) => match[1]);
    expect(values).toEqual(["20", "$5,003.40", "4", "3"]);
  });

  it("gives screen readers every day, also without movements", () => {
    const html = renderToStaticMarkup(<MovementsChart movements={movements} />);
    const table = html.slice(html.indexOf("<tbody>"));
    expect(table.match(/<td>\d+<\/td>/g)).toEqual(["<td>0</td>", "<td>0</td>", "<td>2</td>", "<td>1</td>"]);
    expect(table).toContain("2026-12-02");
  });

  it("draws the chart of an empty database", () => {
    const empty = movements.map((day) => ({ ...day, incoming: 0, outgoing: 0 }));
    expect(renderToStaticMarkup(<MovementsChart movements={empty} />)).not.toContain("NaN");
  });

  it("says when no product is low", () => {
    expect(renderToStaticMarkup(<LowStockList products={[]} />)).toContain("above its minimum stock");
  });
});
