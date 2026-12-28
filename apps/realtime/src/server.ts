import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { realtimeEventsSchema, type RealtimeListeners } from "@inventory/schemas";
import { Server } from "socket.io";
import { isInternalRequest, isValidSocketToken } from "./auth";

const MAX_BODY_BYTES = 10_000;
// After this time the client connects again with a new token, so a user who was
// deactivated stops receiving events.
const MAX_CONNECTION_MS = 15 * 60_000;

type Options = {
  /** REALTIME_INTERNAL_SECRET, shared with the web server. */
  secret: string;
  /** Origins of the web app (MON-07). */
  allowedOrigins: string[];
  maxConnectionMs?: number;
};

/** The body as text, or null when it is too large. */
async function readBody(request: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function parseEvents(text: string) {
  try {
    return realtimeEventsSchema.safeParse(JSON.parse(text)).data;
  } catch {
    return undefined; // not JSON
  }
}

/**
 * Socket.IO server for the browsers, plus two HTTP endpoints:
 * `POST /events` (only the web server) and `GET /health`.
 */
export function createRealtimeServer({ secret, allowedOrigins, maxConnectionMs = MAX_CONNECTION_MS }: Options) {
  async function handle(request: IncomingMessage, response: ServerResponse) {
    const answer = (status: number, body?: object) => {
      response.writeHead(status, body && { "Content-Type": "application/json" });
      response.end(body && JSON.stringify(body));
    };

    const target = `${request.method} ${request.url}`;
    if (target === "GET /health") return answer(200, { status: "ok" });
    if (target !== "POST /events") return answer(404, { error: "Not found" });
    if (!isInternalRequest(secret, request.headers.authorization)) return answer(401, { error: "Invalid secret" });

    const body = await readBody(request);
    if (body === null) return answer(413, { error: "The body is too large" });
    const events = parseEvents(body);
    if (!events) return answer(400, { error: "Invalid events" });

    // The name of the event is its type, so emit() cannot check the pair by itself.
    for (const event of events) io.emit(event.type, event as never);
    return answer(204);
  }

  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      console.error(error);
      response.destroy();
    });
  });

  // The browsers only listen: they have no events to send.
  const io = new Server<Record<string, never>, RealtimeListeners>(server, {
    serveClient: false,
    maxHttpBufferSize: MAX_BODY_BYTES,
    cors: { origin: allowedOrigins },
    // CORS does not cover WebSocket, so the origin is also checked here.
    allowRequest: (request, decide) => decide(null, allowedOrigins.includes(request.headers.origin ?? "")),
  });

  io.use((socket, next) => {
    const isSignedIn = isValidSocketToken(secret, socket.handshake.auth.token);
    next(isSignedIn ? undefined : new Error("Sign in to continue"));
  });

  io.on("connection", (socket) => {
    const timer = setTimeout(() => socket.conn.close(), maxConnectionMs);
    socket.on("disconnect", () => clearTimeout(timer));
  });

  return { server, io };
}
