import type { Metadata } from "next";
import { AiChat } from "@/modules/ai";

export const metadata: Metadata = { title: "Assistant" };

/** S12 Assistant: questions about the inventory, only to read (docs/design/ai-interface.md). */
export default function AssistantPage() {
  return <AiChat />;
}
