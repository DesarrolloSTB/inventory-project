import { AppShell, type ShellUser } from "@/components/layout/app-shell";

/**
 * Layout for private screens (S2-S8, docs/design/ui-ux.md section 2).
 *
 * TODO(IP-32 / IP-37): read the user from the Auth.js session and redirect to
 * /login when signed out. Until then a placeholder user is shown. Change `role`
 * to "OPERATOR" to check that "Users" disappears from the menu.
 */
const placeholderUser: ShellUser = { name: "Demo User", role: "ADMIN" };

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return <AppShell user={placeholderUser}>{children}</AppShell>;
}
