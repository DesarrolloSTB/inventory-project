import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@inventory/ui";

export const metadata: Metadata = { title: "Dashboard" };

const INDICATORS = [
  "Active products",
  "Inventory value",
  "Low stock",
  "Movements today",
] as const;

/** Placeholder until IP-16 adds the real indicators. Shows the loading state of the cards. */
export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold lg:text-2xl">Dashboard</h1>
      <section
        role="status"
        aria-label="Loading indicators"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {INDICATORS.map((label) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
        <span className="sr-only">Loading...</span>
      </section>
    </div>
  );
}
