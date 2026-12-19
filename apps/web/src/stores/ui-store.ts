import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Client-only UI state (ADR-0005). Never put server data here.
 * Only `theme` is persisted; the mobile menu always starts closed.
 */
export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/** localStorage key. Also read by the inline script in the root layout to avoid a theme flash. */
export const UI_STORE_KEY = "inventory-ui";

type UiState = {
  theme: ThemePreference;
  mobileNavOpen: boolean;
  setTheme: (theme: ThemePreference) => void;
  /** Switches between light and dark, starting from what is shown now. */
  toggleTheme: () => void;
  setMobileNavOpen: (open: boolean) => void;
};

export function resolveTheme(theme: ThemePreference): ResolvedTheme {
  if (theme !== "system") return theme;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      theme: "system",
      mobileNavOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set({ theme: resolveTheme(get().theme) === "dark" ? "light" : "dark" }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
    }),
    {
      name: UI_STORE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
);
