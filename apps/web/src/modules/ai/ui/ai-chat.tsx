"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import type { AiChatAnswer, AiChatInput } from "@inventory/schemas";
import { Button, Input } from "@inventory/ui";
import { sendJson } from "@/lib/api-client";
import { errorMessage } from "@/lib/error-message";

type Exchange = { question: string; answer: string };

/** Questions and answers of this visit. They are not saved, and each question is independent. */
export function AiChat() {
  const [text, setText] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const ask = useMutation({
    mutationFn: (input: AiChatInput) => sendJson<AiChatAnswer>("/api/ai/chat", input),
    onSuccess: ({ answer }, { text: question }) => {
      setExchanges((previous) => [...previous, { question, answer }]);
      setText("");
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (text.trim() && !ask.isPending) ask.mutate({ text });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold lg:text-2xl">Assistant</h1>
        <p className="text-sm text-muted-foreground">
          Ask about products, stock, movements, categories or suppliers. It can only read, it does not remember
          previous questions, and it can make mistakes. Questions and inventory data are sent to Groq.
        </p>
      </div>

      <div role="log" aria-label="Answers" className="flex flex-col gap-4">
        {exchanges.map(({ question, answer }, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
            <p className="font-medium break-words">{question}</p>
            <p className="break-words whitespace-pre-wrap">{answer}</p>
          </div>
        ))}
      </div>

      {ask.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(ask.error)}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          aria-label="Your question"
          placeholder="Try: which products are running low?"
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" disabled={ask.isPending}>
          {ask.isPending ? "Thinking..." : "Ask"}
        </Button>
      </form>
    </div>
  );
}
