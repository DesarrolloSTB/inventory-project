import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@inventory/ui";
import { requirePageUser } from "@/lib/authz";
import { UsersView } from "@/modules/auth";

export const metadata: Metadata = { title: "Users" };

async function Users() {
  const user = await requirePageUser();
  if (user.role !== "ADMIN") {
    return <p role="alert">You do not have permission to see this page.</p>;
  }
  return <UsersView />;
}

/** S8 Users (RF-02): only ADMIN. The API checks the role again. */
export default function UsersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Users />
    </Suspense>
  );
}
