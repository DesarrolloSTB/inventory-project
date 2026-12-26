import { createHmac } from "node:crypto";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { io, type Socket } from "socket.io-client";
import { isValidSocketToken } from "../src/auth";
import { createRealtimeServer } from "../src/server";

const SECRET = "test-secret";
const ORIGIN = "http://localhost:3000";
const PRODUCT_ID = "11111111-1111-4111-8111-111111111111";
const occurredAt = "2026-12-02T12:00:00.000Z";

const created = {
  type: "movement.created",
  occurredAt,
  data: {
    movementId: "22222222-2222-4222-8222-222222222222",
    productId: PRODUCT_ID,
    movementType: "OUT",
    quantity: 2,
    stock: 3,
  },
};
const low = {
  type: "stock.low",
  occurredAt,
  data: { productId: PRODUCT_ID, sku: "SKU-001", name: "Keyboard", stock: 3, minStock: 3 },
};

let realtime: ReturnType<typeof createRealtimeServer>;
let url: string;
let sockets: Socket[];

async function start(options: { maxConnectionMs?: number } = {}) {
  realtime = createRealtimeServer({ secret: SECRET, allowedOrigins: [ORIGIN], ...options });
  await new Promise<void>((resolve) => realtime.server.listen(0, "127.0.0.1", resolve)); // port 0: a free one
  url = `http://127.0.0.1:${(realtime.server.address() as AddressInfo).port}`;
}

beforeEach(async () => {
  sockets = [];
  await start();
});

afterEach(async () => {
  for (const socket of sockets) socket.disconnect();
  await realtime.io.close();
});

function token(secret = SECRET, expiresAt = Math.floor(Date.now() / 1000) + 60) {
  return `${expiresAt}.${createHmac("sha256", secret).update(`socket.${expiresAt}`).digest("hex")}`;
}

/** Connects like the browser. Resolves with the socket, or rejects with the error of the server. */
function connect(auth: object, { origin = ORIGIN, transport = "websocket" } = {}): Promise<Socket> {
  const socket = io(url, {
    auth,
    transports: [transport],
    extraHeaders: { origin },
    forceNew: true,
    reconnectionDelay: 10,
  });
  sockets.push(socket);
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

function send(body: string, authorization = `Bearer ${SECRET}`) {
  return fetch(`${url}/events`, { method: "POST", headers: { authorization }, body });
}

describe("POST /events", () => {
  it("sends the events to every connected browser, in order", async () => {
    const clients = await Promise.all([connect({ token: token() }), connect({ token: token() })]);
    const received = clients.map(
      (client) =>
        new Promise<unknown[]>((resolve) => {
          const events: unknown[] = [];
          client.on("movement.created", (event) => events.push(event));
          client.on("stock.low", (event) => resolve([...events, event]));
        }),
    );
    expect((await send(JSON.stringify([created, low]))).status).toBe(204);
    expect(await Promise.all(received)).toEqual([
      [created, low],
      [created, low],
    ]);
  });

  it("rejects a caller without the secret", async () => {
    expect((await send(JSON.stringify([created]), "")).status).toBe(401);
    expect((await send(JSON.stringify([created]), "Bearer other")).status).toBe(401);
  });

  it("rejects a wrong body and a very large one", async () => {
    const wrong = ["not json", "[]", JSON.stringify([{ ...created, type: "other" }])];
    for (const body of wrong) expect((await send(body)).status).toBe(400);
    expect((await send("x".repeat(20_000))).status).toBe(413);
  });
});

describe("connection", () => {
  it.each(["websocket", "polling"])("needs a valid token (%s)", async (transport) => {
    await expect(connect({ token: token() }, { transport })).resolves.toBeDefined();
    const expired = token(SECRET, Math.floor(Date.now() / 1000) - 1);
    for (const auth of [{}, { token: "x" }, { token: 5 }, { token: token("other") }, { token: expired }]) {
      await expect(connect(auth, { transport })).rejects.toThrow("Sign in to continue");
    }
  });

  it.each(["websocket", "polling"])("is only for the origin of the web app (MON-07, %s)", async (transport) => {
    const evil = { origin: "https://evil.example", transport };
    await expect(connect({ token: token() }, evil)).rejects.toThrow();
  });

  it("allows only the origin of the web app in CORS", async () => {
    const allowed = async (origin: string) =>
      (await fetch(`${url}/socket.io/?EIO=4&transport=polling`, { headers: { origin } })).headers.get(
        "access-control-allow-origin",
      );
    expect(await allowed(ORIGIN)).toBe(ORIGIN);
    expect(await allowed("https://evil.example")).toBeNull();
  });

  it("ends after a time, and the browser must show a valid token again", async () => {
    await realtime.io.close();
    await start({ maxConnectionMs: 50 });
    const auth = { token: token() };
    const socket = await connect(auth);
    auth.token = "x"; // the user was deactivated: no new token
    const error = await new Promise<Error>((resolve) => socket.once("connect_error", resolve));
    expect(error.message).toBe("Sign in to continue");
  });
});

it("accepts the example token of docs/api-contracts/websocket-events.md", () => {
  const example = "1796212800.fecee6631b440e1e61bcb15c66dbaab1c61e12b6aaae1291f013faa61d9ed020";
  expect(isValidSocketToken("change-me", example, 1_796_212_799_000)).toBe(true);
  expect(isValidSocketToken("change-me", example, 1_796_212_800_000)).toBe(false);
});

it("answers the health check and 404 to other paths", async () => {
  expect(await (await fetch(`${url}/health`)).json()).toEqual({ status: "ok" });
  expect((await fetch(url)).status).toBe(404);
});
