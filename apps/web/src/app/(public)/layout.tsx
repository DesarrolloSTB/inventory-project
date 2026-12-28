import { PublicHeader } from "@/components/layout/public-header";

/** Layout for public screens (S9-S11, docs/design/ui-ux.md). No session here: see src/proxy.ts. */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 md:p-8">{children}</main>
    </>
  );
}
