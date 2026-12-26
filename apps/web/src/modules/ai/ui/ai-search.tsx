"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { SparklesIcon } from "lucide-react";
import type { AiSearchFilters, AiSearchInput } from "@inventory/schemas";
import { Button, Input, toast } from "@inventory/ui";
import { sendJson } from "@/lib/api-client";
import { errorMessage } from "@/lib/error-message";
import { useProductFiltersStore } from "@/stores/product-filters-store";

/** Writes the filters for the user. The filters bar shows them, so the user can change them. */
export function AiSearch() {
  const [text, setText] = useState("");
  const applyFilters = useProductFiltersStore((s) => s.applyFilters);
  const search = useMutation({
    mutationFn: (input: AiSearchInput) => sendJson<AiSearchFilters>("/api/ai/search", input),
    onSuccess: applyFilters,
    onError: (error) => toast.error(errorMessage(error)),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (text.trim()) search.mutate({ text });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Input
        aria-label="Describe what you are looking for"
        placeholder="Try: low stock electronics"
        maxLength={200}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="sm:max-w-md"
      />
      <Button type="submit" variant="outline" disabled={search.isPending}>
        <SparklesIcon data-icon="inline-start" aria-hidden="true" />
        {search.isPending ? "Searching..." : "Smart search"}
      </Button>
    </form>
  );
}
