import { readFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findRate } from "../src/rates";
import { createExchangeRateServer } from "../src/server";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

let server: Server;
let url: string;

beforeAll(async () => {
  server = createExchangeRateServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve)); // port 0: a free one
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
});

function envelope(fields: string) {
  return `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ex="urn:inventory:exchange">
    <soap:Body><ex:GetExchangeRate>${fields}</ex:GetExchangeRate></soap:Body>
  </soap:Envelope>`;
}

async function send(xml: string) {
  const response = await fetch(`${url}/soap`, {
    method: "POST",
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      SOAPAction: '"urn:inventory:exchange:GetExchangeRate"',
    },
    body: xml,
  });
  return { status: response.status, body: await response.text() };
}

it("publishes the WSDL at /exchange?wsdl", async () => {
  const response = await fetch(`${url}/exchange?wsdl`);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("text/xml");
  expect(await response.text()).toBe(read("../wsdl/exchange-rate.wsdl"));
});

it("uses the same contract as docs/api-contracts", () => {
  expect(read("../wsdl/exchange-rate.wsdl")).toBe(read("../../../docs/api-contracts/exchange-rate.wsdl"));
});

describe("GetExchangeRate", () => {
  it("returns the rate", async () => {
    const { status, body } = await send(envelope("<ex:base>USD</ex:base><ex:quote>EUR</ex:quote>"));
    expect(status).toBe(200);
    expect(body).toContain("<rate>0.9</rate>");
  });

  it.each([
    ["an unknown currency", "<ex:base>USD</ex:base><ex:quote>XXX</ex:quote>", "Unsupported currency pair"],
    ["a missing field", "<ex:base>USD</ex:base>", "base and quote are required"],
    ["an empty request", "", "base and quote are required"],
  ])("answers a Client fault for %s", async (_case, fields, message) => {
    const { status, body } = await send(envelope(fields));
    expect(status).toBe(500);
    expect(body).toContain("<faultcode>soap:Client</faultcode>");
    expect(body).toContain(`<faultstring>${message}</faultstring>`);
  });

  it("does not resolve external entities", async () => {
    const doctype = '<!DOCTYPE a [<!ENTITY file SYSTEM "file:///etc/hosts">]>';
    const { status, body } = await send(doctype + envelope("<ex:base>&file;</ex:base><ex:quote>EUR</ex:quote>"));
    expect(status).toBe(500);
    expect(body).toContain("Invalid XML");
  });

  it("rejects a request that is too large", async () => {
    const { status } = await send(envelope(`<ex:base>${"A".repeat(10_000)}</ex:base>`));
    expect(status).toBe(413);
  });
});

describe("findRate", () => {
  it("converts between two currencies that are not USD", () => {
    expect(findRate("EUR", "GBP")).toBe(0.866667);
  });

  it("is 1 for the same currency", () => {
    expect(findRate("EUR", "EUR")).toBe(1);
  });
});
