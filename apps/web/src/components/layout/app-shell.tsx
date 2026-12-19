"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOutIcon, MenuIcon } from "lucide-react";
import {
  Button,
  buttonVariants,
  cn,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@inventory/ui";
import { useUiStore } from "@/stores/ui-store";
import {
  getNavItemsForRole,
  isActivePath,
  NAV_ITEMS,
  type NavItem,
  type Role,
} from "./nav-items";
import { ThemeToggle } from "./theme-toggle";

export type ShellUser = {
  name: string;
  role: Role;
};

const APP_NAME = "InventoryWeb";

function NavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                // 44px touch target on mobile; left bar marks the current page, not only color.
                "flex min-h-11 items-center gap-3 rounded-md border-l-4 border-transparent px-3 text-base font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:min-h-9 lg:text-sm",
                active && "border-primary bg-muted text-foreground",
              )}
            >
              <Icon className="size-5 shrink-0 lg:size-4" aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function UserBlock({ user }: { user: ShellUser }) {
  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      <p className="text-sm">
        <span className="font-medium">{user.name}</span>
        <span className="text-muted-foreground"> · {user.role}</span>
      </p>
      {/* TODO(IP-32): replace with the Auth.js signOut server action. */}
      <Link
        href="/login"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "min-h-11 w-full lg:min-h-9",
        )}
      >
        <LogOutIcon aria-hidden="true" />
        Sign out
      </Link>
    </div>
  );
}

/**
 * App shell for private screens (S2-S8): fixed sidebar on desktop (lg+),
 * top bar + drawer on mobile and tablet. Menu items depend on `user.role`.
 */
export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);

  // Close the drawer when the screen grows to the desktop layout (lg = 1024px).
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileNavOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [setMobileNavOpen]);

  const items = getNavItemsForRole(user.role);
  const current = NAV_ITEMS.find((item) => isActivePath(pathname, item.href));

  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r bg-card p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Link
          href="/dashboard"
          className="rounded-md px-3 py-1 text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {APP_NAME}
        </Link>
        <nav aria-label="Main" className="flex-1 overflow-y-auto">
          <NavLinks items={items} pathname={pathname} />
        </nav>
        <UserBlock user={user} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background/95 px-2 backdrop-blur md:px-4 lg:h-16 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="size-11 lg:hidden"
            aria-label="Open menu"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen(true)}
          >
            <MenuIcon className="size-5" aria-hidden="true" />
          </Button>
          <span className="flex-1 truncate font-semibold lg:hidden">
            {APP_NAME}
          </span>
          <span className="hidden flex-1 truncate text-sm text-muted-foreground lg:block">
            {current?.label}
          </span>
          <span className="hidden text-sm font-medium lg:inline">
            {user.name}
          </span>
          <ThemeToggle />
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 outline-none md:p-6"
        >
          {children}
        </main>
      </div>

      {/* Mobile / tablet drawer. Esc, the close button or a link closes it; focus returns to the menu button. */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-72 max-w-[85vw] p-0 lg:hidden">
          <SheetHeader className="border-b">
            <SheetTitle>{APP_NAME}</SheetTitle>
            <SheetDescription className="sr-only">Main menu</SheetDescription>
          </SheetHeader>
          <nav aria-label="Main" className="flex-1 overflow-y-auto px-4">
            <NavLinks
              items={items}
              pathname={pathname}
              onNavigate={() => setMobileNavOpen(false)}
            />
          </nav>
          <div className="p-4">
            <UserBlock user={user} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
