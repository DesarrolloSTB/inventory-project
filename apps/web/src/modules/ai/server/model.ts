import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { aiSearchFiltersSchema, type AiSearchFilters } from "@inventory/schemas";
import { z } from "zod";
import type { CategoryOption } from "./rules";

const TIMEOUT_MS = 10_000;

/** What the model answers. It knows the names of the categories, not their ids. */
const answerSchema = z.object({
  q: z.string().describe("Words to find in the product name or SKU, singular and in English. Empty if there are none."),
  category: z.string().nullable().describe("Exact name of one category of the list, or null."),
  lowStock: z.boolean().describe("True only if the user asks for products with low stock."),
});

/** Asks Claude for the filters. The answer is checked with Zod before anyone uses it. */
export async function filtersFromModel(text: string, categories: CategoryOption[]): Promise<AiSearchFilters> {
  const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 0 }); // the rules are the plan B
  const message = await client.messages.parse({
    model: "claude-opus-5-6",
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(answerSchema) },
    system:
      "You turn the search of an inventory user into filters. The user can write in any language. " +
      "If the search names a category, do not repeat it in q. " +
      `Categories: ${JSON.stringify(categories.map(({ name }) => name))}`,
    messages: [{ role: "user", content: text }],
  });
  const answer = message.parsed_output;
  if (message.stop_reason !== "end_turn" || !answer) throw new Error(`No usable answer: ${message.stop_reason}`);

  return aiSearchFiltersSchema.parse({
    q: answer.q,
    categoryId: categories.find(({ name }) => name === answer.category)?.id ?? "",
    lowStock: answer.lowStock,
  });
}
