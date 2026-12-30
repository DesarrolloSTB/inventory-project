import { aiChatInputSchema } from "@inventory/schemas";
import { requireRole } from "@/lib/authz";
import { route } from "@/lib/errors";
import { readBody } from "@/lib/request";
import { answerQuestion } from "@/modules/ai/server";

/** Answers a question about the inventory. It only reads (docs/design/ai-interface.md). */
export const POST = route(async (request) => {
  await requireRole("ADMIN", "OPERATOR");
  const { text, screen } = await readBody(request, aiChatInputSchema);
  return Response.json(await answerQuestion(text, screen));
});
