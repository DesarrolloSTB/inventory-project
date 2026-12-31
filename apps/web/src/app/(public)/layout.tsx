import { PublicHeader } from "@/components/layout/public-header";
import { AssistantWidget } from "@/modules/ai";

/** Layout for public screens (S9-S11, docs/design/ui-ux.md). No session here: see src/proxy.ts. */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 pb-24 md:p-8 md:pb-24">{children}</main>
      <AssistantWidget endpoint="/api/public/ai/chat" mode="public" />
    </>
  );
}
