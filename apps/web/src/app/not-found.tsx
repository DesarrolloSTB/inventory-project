import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@inventory/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">The address is wrong or the page was removed.</p>
      <Link href="/dashboard" className={buttonVariants()}>
        Go to the dashboard
      </Link>
    </main>
  );
}
