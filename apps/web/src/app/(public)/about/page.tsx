import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@inventory/ui";
import { RenderBadge, type RenderStrategy } from "@/components/render-badge";

export const metadata: Metadata = { title: "About" };

const ROUTES: { href: string; strategy: RenderStrategy; generated: string; updated: string }[] = [
  {
    href: "/dashboard",
    strategy: "SSR",
    generated: "On the server, in every request",
    updated: "Every reload reads the database again",
  },
  {
    href: "/about",
    strategy: "SSG",
    generated: "Once, in the build",
    updated: "Only with a new build",
  },
  {
    href: "/catalog",
    strategy: "ISR",
    generated: "In the build, and later again on the server",
    updated: "After 60 seconds, or when a product changes",
  },
  {
    href: "/products",
    strategy: "CSR",
    generated: "In the browser",
    updated: "The browser asks the API again",
  },
  {
    href: "/catalog-static",
    strategy: "Jamstack",
    generated: "HTML in the build, data in the browser",
    updated: "Every visit asks the public API",
  },
];

/**
 * S11 About: the SSG route of ADR-0007. `next build` creates the HTML once.
 * The cache never ends, so the date of the badge is always the date of the build.
 */
export default async function AboutPage() {
  "use cache";
  cacheLife({ revalidate: Infinity, expire: Infinity });
  const generatedAt = new Date().toISOString();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold lg:text-2xl">About InventoryWeb</h1>
        <RenderBadge strategy="SSG" generatedAt={generatedAt} />
      </div>

      <div className="flex max-w-prose flex-col gap-3">
        <p>
          InventoryWeb controls the products, categories, suppliers and stock movements of a small
          business. Administrators manage the data and operators register what comes in and goes out.
        </p>
        <p>
          It is the group project of Esteban Narváez, Bruno Sampedro and Luis Daniel Tumbaco for the
          Web Programming course, seventh semester. It is built with Next.js, React, TypeScript,
          Tailwind CSS, PostgreSQL and Prisma.
        </p>
        <p>
          <Link href="/catalog" className="underline underline-offset-4">
            See the public catalog
          </Link>
        </p>
      </div>

      <section aria-labelledby="rendering-title" className="flex flex-col gap-3">
        <h2 id="rendering-title" className="text-lg font-semibold">
          How the pages are generated
        </h2>
        <p className="text-sm text-muted-foreground">
          Five pages use five different strategies. Each one shows its strategy and the time when its
          content was generated. The dashboard and the products need an account.
        </p>
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Page</TableHead>
                <TableHead>Strategy</TableHead>
                <TableHead>When it is generated</TableHead>
                <TableHead>How it is updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROUTES.map(({ href, strategy, generated, updated }) => (
                <TableRow key={href}>
                  <TableCell>
                    <Link href={href} prefetch={false} className="underline underline-offset-4">
                      {href}
                    </Link>
                  </TableCell>
                  <TableCell>{strategy}</TableCell>
                  <TableCell>{generated}</TableCell>
                  <TableCell>{updated}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </>
  );
}
