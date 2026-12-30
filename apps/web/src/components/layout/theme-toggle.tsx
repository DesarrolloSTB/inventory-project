"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@inventory/ui";
import { useUiStore } from "@/stores/ui-store";

/**
 * Light/dark switch. The icon is chosen with CSS (`dark:` variant), not with
 * state, so server and client HTML match before the store rehydrates.
 */
export function ThemeToggle() {
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-11 lg:size-9"
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
    >
      <SunIcon className="size-5 dark:hidden" aria-hidden="true" />
      <MoonIcon className="hidden size-5 dark:block" aria-hidden="true" />
    </Button>
  );
}
