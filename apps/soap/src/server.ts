import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { listen } from "soap";
import { findRate } from "./rates";

const WSDL_PATH = "/exchange";
const SOAP_PATH = "/soap"; // soap:address of the WSDL
const MAX_REQUEST_BYTES = 10_000;

const wsdl = readFileSync(new URL("../wsdl/exchange-rate.wsdl", import.meta.url), "utf8");

/** Parsed body of GetExchangeRate; null when the element is empty. */
type RateRequest = { base?: unknown; quote?: unknown } | null;

/** A Client fault: the request is wrong, so sending it again will not help. */
function clientFault(faultstring: string) {
  return { Fault: { faultcode: "soap:Client", faultstring, statusCode: 500 } }; // SOAP 1.1 sends every fault with HTTP 500
}

function getExchangeRate(request: RateRequest) {
  const { base, quote } = request ?? {};
  if (typeof base !== "string" || typeof quote !== "string") {
    throw clientFault("base and quote are required");
  }
  const rate = findRate(base, quote);
  if (rate === null) throw clientFault("Unsupported currency pair");
  return { rate };
}

/** HTTP server with the WSDL at /exchange?wsdl and the SOAP operation at /soap. */
export function createExchangeRateServer() {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (request.method === "GET" && url.pathname === WSDL_PATH && url.searchParams.has("wsdl")) {
      response.writeHead(200, { "Content-Type": "text/xml; charset=utf-8" }).end(wsdl);
    } else {
      response.writeHead(404).end();
    }
  });

  listen(server, {
    path: SOAP_PATH,
    xml: wsdl,
    services: { ExchangeRateService: { ExchangeRatePort: { GetExchangeRate: getExchangeRate } } },
    maxRequestBodyBytes: MAX_REQUEST_BYTES,
    suppressStack: true, // internal errors never reach the client
  });
  return server;
}
