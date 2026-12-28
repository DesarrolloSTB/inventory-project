import { cn } from "@inventory/ui";

/** The five strategies of ADR-0007, with the text that the badge shows on hover. */
const STRATEGIES = {
  SSR: "Server-side rendering: the server creates this content in every request",
  SSG: "Static site generation: the HTML was created once, in the build",
  ISR: "Incremental static regeneration: the server creates the HTML again when it is old or a product changes",
  CSR: "Client-side rendering: the browser asks for the data and draws the list",
  Jamstack: "Jamstack: the HTML was created in the build and the browser gets the data from the public API",
} as const;

export type RenderStrategy = keyof typeof STRATEGIES;

// A fixed time zone: the server and the browser must write the same text.
const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Guayaquil",
  dateStyle: "medium",
  timeStyle: "medium",
});

/** Moment when something was generated, with seconds. `value` is an ISO date. */
export function GeneratedTime({ value }: { value: string }) {
  return <time dateTime={value}>{formatter.format(new Date(value))}</time>;
}

/**
 * Evidence of ADR-0007: the strategy of the page and when its content was
 * generated. The time is missing only while the browser loads the data (CSR).
 */
export function RenderBadge({
  strategy,
  generatedAt,
  className,
}: {
  strategy: RenderStrategy;
  generatedAt?: string;
  className?: string;
}) {
  return (
    <span
      data-slot="render-badge"
      title={STRATEGIES[strategy]}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border bg-card px-1.5 py-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums",
        className,
      )}
    >
      <span className="font-semibold text-foreground">{strategy}</span>
      {generatedAt ? <GeneratedTime value={generatedAt} /> : null}
    </span>
  );
}
