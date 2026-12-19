"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Role } from "./nav-items";

export type CurrentUser = {
  name: string;
  role: Role;
};

const CurrentUserContext = createContext<CurrentUser | null>(null);

/**
 * Gives Client Components the signed-in user.
 * TODO(IP-32 / IP-37): the value will come from the Auth.js session.
 */
export function CurrentUserProvider({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return <CurrentUserContext.Provider value={user}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser(): CurrentUser {
  const user = useContext(CurrentUserContext);
  if (!user) throw new Error("useCurrentUser must be used inside CurrentUserProvider");
  return user;
}

/**
 * Only ADMIN can create, edit or delete products (openapi.yaml, RF-02).
 * Hiding the buttons is for usability; the API still answers 403 (IP-37).
 */
export function canManageProducts(role: Role): boolean {
  return role === "ADMIN";
}
