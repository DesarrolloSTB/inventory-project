import { aiChatInputSchema } from "@inventory/schemas";
import { HttpError, route } from "@/lib/errors";
import { readBody } from "@/lib/request";
import { answerPublicQuestion, takePublicChatAttempt } from "@/modules/ai/server";

function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/** Public catalog assistant (no session, rate-limited per IP, public product fields only). */
export const POST = route(async (request) => {
  if (!takePublicChatAttempt(clientIp(request))) {
    throw new HttpError(429, "Too many questions right now. Try again in a minute.");
  }
  const { text } = await readBody(request, aiChatInputSchema);
  return Response.json(await answerPublicQuestion(text));
});
