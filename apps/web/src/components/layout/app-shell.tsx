"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOutIcon, MenuIcon } from "lucide-react";
import {
  Button,
  cn,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@inventory/ui";
import { useRealtime } from "@/hooks/use-realtime";
import { AssistantWidget } from "@/modules/ai";
import { signOutAction } from "@/modules/auth";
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
                "flex min-h-11 items-center gap-3 rounded-md border-l-4 border-transparent px-3 text-base font-medium text-sidebar-foreground transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring lg:min-h-9 lg:text-sm",
                active &&
                  "border-sidebar-primary bg-sidebar-accent text-sidebar-accent-foreground",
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
    <div className="flex flex-col gap-3 border-t border-sidebar-border pt-4">
      <p className="text-sm">
        <span className="font-medium text-sidebar-accent-foreground">
          {user.name}
        </span>
        <span> · {user.role}</span>
      </p>
      <form action={signOutAction}>
        <Button
          type="submit"
          variant="ghost"
          className="min-h-11 w-full border border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring lg:min-h-9"
        >
          <LogOutIcon aria-hidden="true" />
          Sign out
        </Button>
      </form>
    </div>
  );
}

/**
 * App shell for private screens (S2-S8): fixed sidebar on desktop (lg+),
 * top bar + drawer on mobile and tablet. Menu items depend on `user.role`.
 */
export function AppShell({
  user,
  realtimeUrl,
  children,
}: {
  user: ShellUser;
  /** Address of apps/realtime. Without it there are no live alerts. */
  realtimeUrl?: string;
  children: React.ReactNode;
}) {
  useRealtime(realtimeUrl);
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
      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r border-sidebar-border bg-sidebar p-4 text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Link
          href="/dashboard"
          className="rounded-md px-3 py-1 text-lg font-semibold text-sidebar-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          {APP_NAME}
        </Link>
        <nav aria-label="Main" className="flex-1 overflow-y-auto">
          <NavLinks items={items} pathname={pathname} />
        </nav>
        <UserBlock user={user} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-card/95 px-2 backdrop-blur md:px-4 lg:h-16 lg:px-6">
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
          className="flex-1 p-4 pb-24 outline-none md:p-6 md:pb-24"
        >
          {children}
        </main>
      </div>

      {/* Mobile / tablet drawer. Esc, the close button or a link closes it; focus returns to the menu button. */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          className="w-72 max-w-[85vw] border-sidebar-border bg-sidebar p-0 text-sidebar-foreground lg:hidden [&>[data-slot=sheet-close]]:text-sidebar-foreground [&>[data-slot=sheet-close]]:hover:bg-sidebar-accent [&>[data-slot=sheet-close]]:hover:text-sidebar-accent-foreground"
        >
          <SheetHeader className="border-b border-sidebar-border">
            <SheetTitle className="text-sidebar-accent-foreground">{APP_NAME}</SheetTitle>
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

      <AssistantWidget pathname={pathname} />
    </div>
  );
}
