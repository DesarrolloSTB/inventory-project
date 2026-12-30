import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRightIcon,
  LayoutDashboardIcon,
  PackageIcon,
  SparklesIcon,
  TagsIcon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";

/** Mirrors the `Role` enum in packages/db/prisma/schema.prisma. */
export type Role = "ADMIN" | "OPERATOR";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see the item. Omitted means every signed-in role. */
  roles?: readonly Role[];
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/products", label: "Products", icon: PackageIcon },
  { href: "/movements", label: "Movements", icon: ArrowLeftRightIcon },
  { href: "/categories", label: "Categories", icon: TagsIcon },
  { href: "/suppliers", label: "Suppliers", icon: TruckIcon },
  { href: "/assistant", label: "Assistant", icon: SparklesIcon },
  // Hidden for OPERATOR only for usability; the server still answers 403 (RF-02, IP-37).
  { href: "/users", label: "Users", icon: UsersIcon, roles: ["ADMIN"] },
];

export function getNavItemsForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
