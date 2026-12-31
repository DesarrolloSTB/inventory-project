"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { BotIcon, LoaderCircleIcon, SendIcon, XIcon } from "lucide-react";
import type { AiChatAnswer, AiChatInput, AiChatScreen } from "@inventory/schemas";
import { AI_CHAT_SCREEN_LABELS } from "@inventory/schemas";
import { Button, Input } from "@inventory/ui";
import { sendJson } from "@/lib/api-client";
import { errorMessage } from "@/lib/error-message";

type Exchange = {
  question: string;
  answer: string;
  screen: AiChatScreen;
};

type AskInput = AiChatInput & { screen: AiChatScreen };

const SCREEN_SUGGESTIONS: Record<AiChatScreen, string[]> = {
  dashboard: ["Summarize this dashboard", "Which products need attention?"],
  products: ["Which products are low on stock?", "How many products are listed?"],
  "product-detail": ["Which products are low on stock?", "Summarize the inventory"],
  "product-form": ["What does minimum stock mean?", "Which products are running low?"],
  movements: ["Summarize recent movements", "Which products had outgoing stock?"],
  "movement-form": ["How do incoming and outgoing movements affect stock?", "Which products are low on stock?"],
  categories: ["Which categories have the most products?", "Which products are low on stock?"],
  suppliers: ["List the suppliers", "Which products are low on stock?"],
  users: ["What inventory information can you help me with?"],
  catalog: ["Which products are in stock?", "What is the price of USB-C cable?"],
  other: ["Which products are low on stock?", "Summarize the inventory"],
};

function screenFromPathname(pathname: string): AiChatScreen {
  if (pathname === "/dashboard") return "dashboard";
  if (pathname === "/products") return "products";
  if (pathname === "/products/new") return "product-form";
  if (pathname.startsWith("/products/")) return "product-detail";
  if (pathname === "/movements") return "movements";
  if (pathname === "/movements/new") return "movement-form";
  if (pathname === "/categories") return "categories";
  if (pathname === "/suppliers") return "suppliers";
  if (pathname === "/users") return "users";
  if (pathname === "/catalog" || pathname === "/catalog-static") return "catalog";
  return "other";
}

function useAiConversation(endpoint: string) {
  const [text, setText] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const ask = useMutation({
    mutationFn: (input: AskInput) => sendJson<AiChatAnswer>(endpoint, input),
    onSuccess: ({ answer }, { text: question, screen }) => {
      setExchanges((previous) => [...previous, { question, answer, screen }]);
      setText("");
    },
  });

  function submitQuestion(question: string, screen: AiChatScreen) {
    if (question.trim() && !ask.isPending) {
      ask.mutate({ text: question.trim(), screen });
    }
  }

  function handleSubmit(event: FormEvent, screen: AiChatScreen) {
    event.preventDefault();
    submitQuestion(text, screen);
  }

  return { ask, exchanges, handleSubmit, setText, submitQuestion, text };
}

type Conversation = ReturnType<typeof useAiConversation>;

function ConversationBody({
  conversation,
  screen,
  mode,
  inputRef,
}: {
  conversation: Conversation;
  screen: AiChatScreen;
  mode: "private" | "public";
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ block: "end" });
  }, [conversation.ask.isPending, conversation.exchanges.length]);

  // Sending disables the button that had the focus. Keep it in the panel, so Esc still works.
  useEffect(() => {
    inputRef.current?.focus();
  }, [conversation.ask.isPending, inputRef]);

  return (
    <>
      <div
        role="log"
        aria-label="Assistant conversation"
        aria-live="polite"
        className="flex-1 space-y-3 overflow-y-auto px-4 py-3"
      >
        {conversation.exchanges.length === 0 ? (
          <div className="space-y-3">
            <div className="flex gap-2 rounded-lg bg-muted p-3 text-sm">
              <BotIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <p>
                {mode === "public"
                  ? "Ask me about products in the public catalog. I can only read public product data."
                  : "Ask me about this screen or your inventory. I can only read data."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Suggested questions">
              {SCREEN_SUGGESTIONS[screen].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={conversation.ask.isPending}
                  onClick={() => conversation.submitQuestion(suggestion, screen)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          conversation.exchanges.map(({ question, answer, screen: exchangeScreen }, index) => (
            <div key={`${index}-${question}`} className="space-y-2">
              <div className="ml-auto max-w-[90%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
                <p className="mb-1 text-[11px] opacity-80">{AI_CHAT_SCREEN_LABELS[exchangeScreen]}</p>
                <p className="break-words">{question}</p>
              </div>
              <div className="flex max-w-[94%] gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
                <BotIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <p className="break-words whitespace-pre-wrap">{answer}</p>
              </div>
            </div>
          ))
        )}
        {conversation.ask.isPending && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircleIcon className="size-4 motion-safe:animate-spin" aria-hidden="true" />
            Thinking...
          </p>
        )}
        <div ref={endOfMessagesRef} />
      </div>

      {conversation.ask.isError && (
        <p role="alert" className="mx-4 mb-2 text-sm text-destructive">
          {errorMessage(conversation.ask.error)}
        </p>
      )}

      <form
        onSubmit={(event) => conversation.handleSubmit(event, screen)}
        className="flex items-center gap-2 border-t border-border bg-card p-3"
      >
        <Input
          ref={inputRef}
          aria-label="Ask about this screen or inventory"
          placeholder="Write your question..."
          maxLength={500}
          value={conversation.text}
          onChange={(event) => conversation.setText(event.target.value)}
        />
        <Button
          type="submit"
          disabled={!conversation.text.trim() || conversation.ask.isPending}
          className="shrink-0"
        >
          <SendIcon data-icon="inline-start" aria-hidden="true" />
          {conversation.ask.isPending ? "Sending..." : "Ask"}
        </Button>
      </form>
    </>
  );
}

export function AssistantWidget({
  pathname,
  endpoint = "/api/ai/chat",
  mode = "private",
}: {
  pathname?: string;
  endpoint?: string;
  mode?: "private" | "public";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const routePathname = usePathname();
  const currentPathname = pathname ?? routePathname;
  const screen = mode === "public" ? "catalog" : screenFromPathname(currentPathname);
  const conversation = useAiConversation(endpoint);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
    else if (wasOpenRef.current) launcherRef.current?.focus();
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  if (mode === "public" && currentPathname !== "/catalog" && currentPathname !== "/catalog-static") {
    return null;
  }

  return (
    <>
      {isOpen && (
        <section
          id="inventory-assistant-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="inventory-assistant-title"
          onKeyDown={(event) => event.key === "Escape" && setIsOpen(false)}
          className="fixed inset-x-3 bottom-20 z-50 flex h-[min(34rem,calc(100dvh-7rem))] flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl sm:inset-x-auto sm:right-6 sm:w-[min(24rem,calc(100vw-3rem))]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <BotIcon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="inventory-assistant-title" className="truncate text-sm font-semibold">
                  Inventory assistant
                </h2>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="size-2 rounded-full bg-success" aria-hidden="true" />
                  Viewing {AI_CHAT_SCREEN_LABELS[screen]}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close assistant"
              onClick={() => setIsOpen(false)}
              className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <XIcon className="size-4" aria-hidden="true" />
            </button>
          </header>
          <ConversationBody conversation={conversation} screen={screen} mode={mode} inputRef={inputRef} />
        </section>
      )}

      <div className="fixed bottom-4 right-3 z-50 sm:bottom-6 sm:right-6">
        <button
          ref={launcherRef}
          type="button"
          aria-label={isOpen ? "Close assistant launcher" : "Need help? Open assistant"}
          aria-expanded={isOpen}
          aria-controls="inventory-assistant-panel"
          onClick={() => setIsOpen((open) => !open)}
          className="group flex min-h-14 items-center gap-2 rounded-full border border-primary/30 bg-card p-1.5 pl-4 text-sm font-medium text-card-foreground shadow-lg outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          {!isOpen && <span>Need help?</span>}
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            {isOpen ? (
              <XIcon className="size-5" aria-hidden="true" />
            ) : (
              <BotIcon className="size-5" aria-hidden="true" />
            )}
          </span>
        </button>
      </div>
    </>
  );
}
