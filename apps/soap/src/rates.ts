/** Simulated fixed rates: units of each currency for 1 USD (docs/api-contracts/exchange-rate.md). */
const UNITS_PER_USD = new Map([
  ["USD", 1],
  ["EUR", 0.9],
  ["GBP", 0.78],
  ["PEN", 3.75],
]);

const DECIMALS = 6;

/** Units of `quote` for 1 unit of `base`, or null when a currency is unknown. */
export function findRate(base: string, quote: string): number | null {
  const baseUnits = UNITS_PER_USD.get(base);
  const quoteUnits = UNITS_PER_USD.get(quote);
  if (baseUnits === undefined || quoteUnits === undefined) return null;
  return Number((quoteUnits / baseUnits).toFixed(DECIMALS));
}
