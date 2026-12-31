import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { getExchangeRate } from "@/lib/exchange-rate";

const wsdl = readFileSync(new URL("../../../docs/api-contracts/exchange-rate.wsdl", import.meta.url), "utf8");

const envelope = (content: string) =>
  `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body>${content}</soap:Body></soap:Envelope>`;
const RATE = envelope('<GetExchangeRateResponse xmlns="urn:inventory:exchange"><rate>0.9</rate></GetExchangeRateResponse>');
const FAULT = envelope(
  "<soap:Fault><faultcode>soap:Client</faultcode><faultstring>Unsupported currency pair</faultstring></soap:Fault>",
);

let server: Server;
let url: string;
let lastRequest = "";

/** Fake SOAP service: apps never import each other, so the real one is tested in apps/soap. */
beforeAll(async () => {
  server = createServer(async (request, response) => {
    response.setHeader("Content-Type", "text/xml; charset=utf-8");
    if (request.method === "GET") return response.end(wsdl);
    lastRequest = "";
    for await (const chunk of request) lastRequest += chunk;
    const known = lastRequest.includes("EUR");
    response.writeHead(known ? 200 : 500).end(known ? RATE : FAULT);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
});

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

it("sends base and quote and returns the rate as a number", async () => {
  expect(await getExchangeRate("USD", "EUR", url)).toBe(0.9);
  expect(lastRequest).toMatch(/base>USD<.*quote>EUR</);
});

it("returns null when the service answers a Fault", async () => {
  expect(await getExchangeRate("USD", "XXX", url)).toBeNull();
});

it("returns null when the service is down", async () => {
  expect(await getExchangeRate("USD", "EUR", "http://127.0.0.1:1")).toBeNull();
});
