import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, CardContent, Skeleton } from "@inventory/ui";
import { getSessionUser } from "@/lib/authz";
import { LoginForm } from "@/modules/auth";

export const metadata: Metadata = { title: "Sign in" };

async function Login({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  await connection(); // the session is read in every request, never at build time
  if (await getSessionUser()) redirect("/dashboard");
  const { callbackUrl } = await searchParams;
  return <LoginForm callbackUrl={typeof callbackUrl === "string" ? callbackUrl : undefined} />;
}

/** S1 Login (RF-01). */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-semibold">InventoryWeb</h1>
      <Card className="w-full max-w-[400px]">
        <CardContent>
          <Suspense fallback={<Skeleton className="h-52 w-full" />}>
            <Login searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
      <Link
        href="/catalog"
        className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        Browse public catalog
      </Link>
    </main>
  );
}
