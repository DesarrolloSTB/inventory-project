import type { PageQuery } from "@inventory/schemas";

/** `skip` and `take` of Prisma for a page. */
export function pageArgs({ page, pageSize }: PageQuery) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}
