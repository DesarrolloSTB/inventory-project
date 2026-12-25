import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { MuiLabProvider } from "./provider";

export default function MuiLabLayout({ children }: LayoutProps<"/lab/mui">) {
  return (
    <AppRouterCacheProvider>
      <MuiLabProvider>{children}</MuiLabProvider>
    </AppRouterCacheProvider>
  );
}
