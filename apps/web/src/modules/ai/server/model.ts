import { aiSearchFiltersSchema, type AiSearchFilters } from "@inventory/schemas";
import { z } from "zod";
import { askGroq } from "./groq";
import type { CategoryOption } from "./rules";

/** What the model answers. It knows the names of the categories, not their ids. */
const answerSchema = z.object({
  q: z.string().describe("Words to find in the product name or SKU, singular and in English. Empty if there are none."),
  category: z.string().nullable().describe("Exact name of one category of the list, or null."),
  lowStock: z.boolean().describe("True only if the user asks for products with low stock."),
});

/** Asks Qwen (on Groq) for the filters. The answer is checked with Zod before anyone uses it. */
export async function filtersFromModel(text: string, categories: CategoryOption[]): Promise<AiSearchFilters> {
  const { content } = await askGroq(
    [
      {
        role: "system",
        content:
          "You turn the search of an inventory user into filters. The user can write in any language. " +
          "Set category only if the user writes its name, in any language. Never guess it from the product. " +
          "If the search names a category, do not repeat it in q. " +
          'Write q in English and in singular: "chairs" is "chair". ' +
          `Categories: ${JSON.stringify(categories.map(({ name }) => name))}`,
      },
      { role: "user", content: text },
    ],
    {
      max_completion_tokens: 200, // the free plan rejects requests that reserve more than 1000 per minute
      response_format: {
        type: "json_schema",
        json_schema: { name: "filters", strict: true, schema: z.toJSONSchema(answerSchema) },
      },
    },
  );
  const answer = answerSchema.parse(JSON.parse(content ?? ""));

  return aiSearchFiltersSchema.parse({
    q: answer.q,
    categoryId: categories.find(({ name }) => name === answer.category)?.id ?? "",
    lowStock: answer.lowStock,
  });
}
