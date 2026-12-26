import type { AiSearchFilters } from "@inventory/schemas";
import { listCategories } from "@/modules/categories/server";
import { filtersFromModel } from "./model";
import { filtersFromRules } from "./rules";

/** Text to product filters: Claude when there is an API key, and the rules without it or if it fails. */
export async function searchFilters(text: string): Promise<AiSearchFilters> {
  const { items: categories } = await listCategories({ page: 1, pageSize: 100 });
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return await filtersFromModel(text, categories);
    } catch (error) {
      console.warn("AI search failed, using the rules:", error instanceof Error ? error.message : error);
    }
  }
  return filtersFromRules(text, categories);
}
