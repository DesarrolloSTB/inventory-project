import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";

/**
 * Shared frame of the library demos (ADR-0009). It uses only our own
 * components: each library is loaded by the layout of its own route.
 */
export default function LabLayout({ children }: LayoutProps<"/lab">) {
  return (
    <>
      <header className="flex items-center gap-2 border-b bg-card px-4 py-2">
        <nav aria-label="Library demos" className="flex flex-1 flex-wrap items-center gap-x-4 text-sm">
          <Link href="/lab/chakra" className="py-2 underline-offset-4 hover:underline">
            Chakra UI
          </Link>
          <Link href="/lab/mui" className="py-2 underline-offset-4 hover:underline">
            Material UI
          </Link>
          <Link href="/products" className="py-2 text-muted-foreground underline-offset-4 hover:underline">
            Back to the app
          </Link>
        </nav>
        <ThemeToggle />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4 md:p-8">{children}</main>
    </>
  );
}
