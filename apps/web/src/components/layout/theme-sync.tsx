"use client";

import { useEffect } from "react";
import { resolveTheme, useUiStore } from "@/stores/ui-store";

/** Keeps the `.dark` class on <html> in sync with the ui-store (and the OS when theme is "system"). */
export function ThemeSync() {
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    const apply = () => {
      const resolved = resolveTheme(theme);
      const root = document.documentElement;
      root.classList.toggle("dark", resolved === "dark");
      root.style.colorScheme = resolved;
    };
    apply();

    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  return null;
}
