import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { ChakraLabProvider } from "./provider";

/**
 * AppRouterCacheProvider only collects the Emotion styles of the server. It
 * comes from MUI, but Chakra needs it too: without it, the styles that Emotion
 * writes inside the HTML stop React from hydrating the page.
 */
export default function ChakraLabLayout({ children }: LayoutProps<"/lab/chakra">) {
  return (
    <AppRouterCacheProvider options={{ key: "chakra" }}>
      <ChakraLabProvider>{children}</ChakraLabProvider>
    </AppRouterCacheProvider>
  );
}
