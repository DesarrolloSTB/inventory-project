import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@inventory/ui";
import { NewMovement } from "@/modules/movements";

export const metadata: Metadata = { title: "New movement" };

/** S5 movement form (IP-31), also in a dialog of /movements. */
export default function NewMovementPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="text-xl font-semibold lg:text-2xl">New movement</h1>
      <Card>
        <CardHeader>
          <CardTitle>Stock movement</CardTitle>
          <CardDescription>An OUT movement cannot leave the stock below zero.</CardDescription>
        </CardHeader>
        <CardContent>
          <NewMovement />
        </CardContent>
      </Card>
    </div>
  );
}
