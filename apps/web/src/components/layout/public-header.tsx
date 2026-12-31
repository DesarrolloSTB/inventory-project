"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants, cn } from "@inventory/ui";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/catalog", label: "Catalog" },
  { href: "/catalog-static", label: "Static catalog" },
  { href: "/about", label: "About" },
] as const;

/** Top bar of the public screens (S9-S11). It never reads the session, so the pages can stay static. */
export function PublicHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 px-4 py-2 md:px-8">
        <span className="flex-1 font-semibold sm:flex-none">InventoryWeb</span>
        {/* On a phone the links go to a second line. */}
        <nav
          aria-label="Public pages"
          className="order-last flex basis-full flex-wrap items-center gap-x-4 text-sm sm:order-none sm:flex-1 sm:basis-auto"
        >
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center underline-offset-4 hover:underline",
                pathname === href ? "font-semibold" : "text-muted-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        {/* /dashboard sends to the login when nobody is signed in. */}
        <Link href="/dashboard" prefetch={false} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Open the app
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
