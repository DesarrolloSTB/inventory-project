import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import type { RealtimeListeners } from "@inventory/schemas";
import { toast } from "@inventory/ui";
import { getJson } from "@/lib/api-client";

const RETRY_MS = 30_000;
const ALERT_MS = 10_000;

/**
 * Listens to apps/realtime (docs/api-contracts/websocket-events.md). An event is
 * only a signal: the data always comes again from the server (ADR-0005).
 * Without `url` it does nothing.
 */
export function useRealtime(url: string | undefined) {
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    if (!url) return;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let wasConnected = false;

    function refresh() {
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["movements"] });
      router.refresh(); // the dashboard is drawn on the server
    }

    const socket: Socket<RealtimeListeners> = io(url, {
      reconnectionDelayMax: RETRY_MS,
      // Runs in every connection, because the token lasts one minute. Without a token the service says no.
      auth: (send) => {
        getJson<{ token: string }>("/api/realtime/token").then(send, () => send({}));
      },
    });

    socket.on("connect", () => {
      if (wasConnected) refresh(); // some events may be lost
      wasConnected = true;
    });
    socket.on("connect_error", () => {
      // Socket.IO tries again by itself, except when the service rejects the token.
      if (!socket.active) retry = setTimeout(() => socket.connect(), RETRY_MS);
    });
    socket.on("movement.created", refresh);
    socket.on("stock.low", ({ data: { productId, sku, name, stock, minStock } }) => {
      toast.warning(`Low stock: ${name}`, {
        id: `low-stock-${productId}`, // a new alert of the same product replaces the old one
        description: `${sku} has ${stock} left. The minimum is ${minStock}.`,
        duration: ALERT_MS,
        action: { label: "View", onClick: () => router.push(`/products/${productId}`) },
      });
    });

    return () => {
      clearTimeout(retry);
      socket.disconnect();
    };
  }, [url, queryClient, router]);
}
