import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@inventory/ui";
import { AppShell } from "@/components/layout/app-shell";
import { CurrentUserProvider } from "@/components/layout/current-user";
import { requirePageUser } from "@/lib/authz";

/** Goes to /login when nobody is signed in. The menu depends on the role (RF-02). */
async function SignedInShell({ children }: { children: ReactNode }) {
  const user = await requirePageUser();
  return (
    <CurrentUserProvider user={user}>
      <AppShell user={user} realtimeUrl={process.env.REALTIME_URL}>
        {children}
      </AppShell>
    </CurrentUserProvider>
  );
}

function LoadingShell() {
  return (
    <div role="status" className="flex flex-1 flex-col gap-4 p-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-64 w-full" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}

/** Layout for private screens (S2-S8, docs/design/ui-ux.md section 2). */
export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    // The session is read in every request, so it waits inside <Suspense>.
    <Suspense fallback={<LoadingShell />}>
      <SignedInShell>{children}</SignedInShell>
    </Suspense>
  );
}
