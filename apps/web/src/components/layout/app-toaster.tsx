"use client";

import { useSyncExternalStore } from "react";
import { Toaster } from "@inventory/ui";
import { useUiStore } from "@/stores/ui-store";

const subscribe = () => () => {};

/** Toast area for the whole app; follows the theme saved in ui-store. */
export function AppToaster() {
  const theme = useUiStore((s) => s.theme);
  // The persisted theme is only known in the browser; render "system" on the server.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  // Above the floating assistant button, which is in the same corner.
  const offset = { bottom: 96 };
  return <Toaster theme={mounted ? theme : "system"} offset={offset} mobileOffset={offset} />;
}
