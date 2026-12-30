# Dashboard indicators

[Jira IP-16](https://brunosapedro123.atlassian.net/browse/IP-16) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13434882)

## KPI definitions (RF-06)

| Indicator | Formula and source | Display | Refresh |
| --- | --- | --- | --- |
| Total active products | COUNT Product WHERE active=true | Card, units | Refetch after product mutation; movement.created can invalidate summary |
| Inventory value | SUM(price × stock) for active products, PostgreSQL Decimal, USD | Currency card | movement.created; product price/active mutation |
| Low-stock products | COUNT active Product WHERE stock <= minStock | Warning card | stock.low and movement.created; minStock/active mutation |
| Movements last 7 days | COUNT Movement grouped by type IN/OUT and day, rolling seven calendar days including today in America/Guayaquil | Grouped bar chart; zero-fill missing days | movement.created |

The fourth KPI counts movement records. Store timestamps in UTC and use the same reporting window for the server query and display. The window starts at local midnight six days ago and ends just before the next local midnight. Return zeros for empty tables and serialize currency as a decimal string.

## GraphQL response

`inventorySummary` exposes `activeProducts`, `inventoryValue`, `lowStockProducts`, and `movements`. The movement series returns seven entries sorted by local date from oldest to newest. Each entry has `date` (YYYY-MM-DD), `incoming`, and `outgoing`. Use zero counts for dates with no movement records.

## Manual verification fixture

| Product | Active | Price | Stock | Minimum |
| --- | --- | --- | --- | --- |
| A | Yes | 10.00 | 8 | 3 |
| B | Yes | 5.00 | 2 | 2 |
| C | Yes | 2.50 | 0 | 1 |
| D | No | 20.00 | 5 | 1 |

The fixture yields 3 active products, USD 90.00 (80 + 10 + 0) and 2 low-stock products (B and C). For an as-of date of 2026-12-02 in America/Guayaquil, the UTC interval is `[2026-11-26T05:00:00Z, 2026-12-03T05:00:00Z)`.

| Movement time (UTC) | Type | Quantity |
| --- | --- | --- |
| 2026-11-26T05:00:00Z | IN | 8 |
| 2026-11-27T18:00:00Z | IN | 4 |
| 2026-12-02T14:00:00Z | OUT | 2 |
| 2026-11-26T04:59:59Z | OUT | 1 |

| Local date | Incoming | Outgoing |
| --- | --- | --- |
| 2026-11-26 | 1 | 0 |
| 2026-11-27 | 1 | 0 |
| 2026-11-28 | 0 | 0 |
| 2026-11-29 | 0 | 0 |
| 2026-11-30 | 0 | 0 |
| 2026-12-01 | 0 | 0 |
| 2026-12-02 | 0 | 1 |

Expected chart totals are 2 IN and 1 OUT. The fixture is the Sprint 1 verification dataset. Compare with the IP-36 seed when available and use the same formulas in the IP-48 implementation.
