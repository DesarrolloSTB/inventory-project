const TIMEOUT_MS = 10_000;

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type Message =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content?: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

/** Groq answered with an error. 429 is the limit of the plan. */
export class GroqError extends Error {
  constructor(readonly status: number) {
    super(`Groq answered ${status}`);
    this.name = "GroqError";
  }
}

/** One request to Qwen, hosted by Groq. Returns the message of the model. */
export async function askGroq(messages: Message[], options: Record<string, unknown>) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({ model: "qwen/qwen3.8-27b", reasoning_effort: "none", temperature: 0, messages, ...options }),
  });
  if (!response.ok) throw new GroqError(response.status);
  const completion = (await response.json()) as {
    choices: { message: { content?: string | null; tool_calls?: ToolCall[] } }[];
  };
  return completion.choices[0].message;
}
