import { RefreshCwIcon } from "lucide-react";
import { Button, Skeleton } from "@inventory/ui";
import { errorMessage } from "@/lib/error-message";

/** Loading state of a list (RF-10). */
export function ListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-2">
      {[1, 2, 3, 4, 5].map((row) => (
        <Skeleton key={row} className="h-12 w-full" />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}

/** Error state of a list, with a button to try again (RF-10). `title`: "Could not load the ...". */
export function ListError({ title, error, onRetry }: { title: string; error: unknown; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-6"
    >
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
      <Button variant="outline" onClick={onRetry}>
        <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}
