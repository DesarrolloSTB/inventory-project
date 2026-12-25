import { Card, CardContent, CardHeader, CardTitle, cn } from "@inventory/ui";
import type { InventorySummary } from "../server/queries";

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });

// Filled or outlined, not two colors: it also works for color-blind people and in print.
const IN = "border-primary bg-primary";
const OUT = "border-primary";

function Bar({ count, max, className }: { count: number; max: number; className: string }) {
  if (count === 0) return <div className="w-3.5 sm:w-5" />;
  return (
    <div className="flex h-full w-3.5 sm:w-5 flex-col justify-end text-center text-xs">
      {count}
      <div className={cn("rounded-t-sm border-2 border-b-0", className)} style={{ height: `${(count / max) * 85}%` }} />
    </div>
  );
}

function LegendItem({ className, children }: { className: string; children: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-3 rounded-xs border-2", className)} />
      {children}
    </span>
  );
}

/** Number of movements per day. The bars are for the eyes; screen readers get the table. */
export function MovementsChart({ movements }: Pick<InventorySummary, "movements">) {
  const max = Math.max(1, ...movements.flatMap((m) => [m.incoming, m.outgoing]));
  const days = movements.map((m) => ({ ...m, label: weekday.format(new Date(m.date)) }));

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>
          <h2>Movements, last 7 days</h2>
        </CardTitle>
        <div aria-hidden className="flex gap-4 text-xs text-muted-foreground">
          <LegendItem className={IN}>IN</LegendItem>
          <LegendItem className={OUT}>OUT</LegendItem>
        </div>
      </CardHeader>
      <CardContent>
        <div aria-hidden className="grid grid-cols-7">
          {days.map(({ date, label, incoming, outgoing }) => (
            <div key={date} className="flex flex-col text-center">
              <div className="flex h-40 items-end justify-center gap-0.5 border-b">
                <Bar count={incoming} max={max} className={IN} />
                <Bar count={outgoing} max={max} className={OUT} />
              </div>
              <span className="pt-2 text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
        <table className="sr-only">
          <caption>Number of movements per day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">IN</th>
              <th scope="col">OUT</th>
            </tr>
          </thead>
          <tbody>
            {days.map(({ date, incoming, outgoing }) => (
              <tr key={date}>
                <th scope="row">{date}</th>
                <td>{incoming}</td>
                <td>{outgoing}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
