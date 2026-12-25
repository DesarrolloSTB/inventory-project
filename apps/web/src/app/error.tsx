"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@inventory/ui";

/**
 * Shown when a page fails while rendering (RF-10). It never prints the error
 * message; `digest` is the code that finds the full error in the server log.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <div role="alert" className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground">The page could not be shown. Try again in a moment.</p>
        {digest ? <p className="text-xs text-muted-foreground">Error code: {digest}</p> : null}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={retry}>Try again</Button>
        <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
          Go to the dashboard
        </Link>
      </div>
    </main>
  );
}
