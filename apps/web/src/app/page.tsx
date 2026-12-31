import Link from "next/link";
import { buttonVariants } from "@inventory/ui";
import { PublicHeader } from "@/components/layout/public-header";

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-6 p-6 text-center md:p-8">
        <div className="flex max-w-lg flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Inventory Management System</h1>
          <p className="text-sm text-muted-foreground">
            Manage products, categories, suppliers, and stock movements, or browse the public catalog.
          </p>
        </div>
        <nav aria-label="Start" className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/login" prefetch={false} className={buttonVariants({ size: "lg" })}>
            Sign in
          </Link>
          <Link href="/catalog" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Public catalog
          </Link>
        </nav>
      </main>
    </>
  );
}
