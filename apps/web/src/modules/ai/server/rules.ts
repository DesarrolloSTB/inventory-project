import type { AiSearchFilters } from "@inventory/schemas";

export type CategoryOption = { id: string; name: string };

const LOW_STOCK = /\b(low[- ](in )?stock|running (low|out)|almost out)\b/g;
const EXTRA_WORDS = new Set(
  "a an the all any some show me find list search get i need want see with that are is have of in on for from and category product stock".split(" "),
);

/** Lowercase words without punctuation or a final plural "s": "Chairs," is "chair". */
function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,.;:!?"()]+/)
    .filter(Boolean)
    .map((word) => word.replace(/([^s])s$/, "$1"));
}

/** Simple keyword rules. They work without an API key and without internet. */
export function filtersFromRules(text: string, categories: CategoryOption[]): AiSearchFilters {
  const withoutLowStock = text.toLowerCase().replace(LOW_STOCK, " ");
  let rest = ` ${toWords(withoutLowStock).join(" ")} `;

  const category = categories.find(({ name }) => rest.includes(` ${toWords(name).join(" ")} `));
  if (category) rest = rest.replace(` ${toWords(category.name).join(" ")} `, " ");

  return {
    q: toWords(rest).filter((word) => !EXTRA_WORDS.has(word)).join(" "),
    categoryId: category?.id ?? "",
    lowStock: withoutLowStock !== text.toLowerCase(),
  };
}
