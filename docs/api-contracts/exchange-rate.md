# SOAP exchange rate

[Jira IP-43](https://brunosapedro123.atlassian.net/browse/IP-43) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13467679) · Contract: [exchange-rate.wsdl](./exchange-rate.wsdl)

One SOAP 1.1 operation, `GetExchangeRate`, answers how many units of the `quote` currency are 1 unit of the `base` currency. The product detail page uses it to show the price in euros.

| Part | Where |
| --- | --- |
| Service | `apps/soap/src/server.ts`, port 4003 |
| WSDL | `http://localhost:4003/exchange?wsdl` |
| Operation | `POST http://localhost:4003/soap` |
| Client | `apps/web/src/lib/exchange-rate.ts` |
| Page | `/products/{id}` |

## Run

```bash
pnpm --filter @inventory/soap dev   # terminal 1
pnpm --filter @inventory/web dev    # terminal 2
```

`pnpm turbo run dev` starts both. `SOAP_URL` tells the web app where the service is (default `http://localhost:4003`).

## Rates

The rates are simulated and fixed in `apps/soap/src/rates.ts`.

| Currency | Units for 1 USD |
| --- | --- |
| USD | 1 |
| EUR | 0.90 |
| GBP | 0.78 |
| PEN | 3.75 |

The rate between two other currencies goes through USD and has up to 6 decimals: EUR to GBP is 0.78 / 0.90 = 0.866667.

## Request

Send `Content-Type: text/xml; charset=utf-8` and `SOAPAction: "urn:inventory:exchange:GetExchangeRate"`.

```xml
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:ex="urn:inventory:exchange">
  <soap:Body>
    <ex:GetExchangeRate>
      <ex:base>USD</ex:base>
      <ex:quote>EUR</ex:quote>
    </ex:GetExchangeRate>
  </soap:Body>
</soap:Envelope>
```

## Response

HTTP 200:

```xml
<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:tns="urn:inventory:exchange">
  <soap:Body>
    <GetExchangeRateResponse xmlns="urn:inventory:exchange">
      <rate>0.9</rate>
    </GetExchangeRateResponse>
  </soap:Body>
</soap:Envelope>
```

## Fault

An unknown currency answers HTTP 500, the status that SOAP 1.1 uses for every fault. `soap:Client` means that the request is wrong and sending it again will not help.

```xml
<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:tns="urn:inventory:exchange">
  <soap:Body>
    <soap:Fault>
      <faultcode>soap:Client</faultcode>
      <faultstring>Unsupported currency pair</faultstring>
    </soap:Fault>
  </soap:Body>
</soap:Envelope>
```

| Case | Answer |
| --- | --- |
| Unknown currency | `soap:Client`, `Unsupported currency pair` |
| `base` or `quote` missing | `soap:Client`, `base and quote are required` |
| Invalid XML, or an external entity | HTTP 500, `Invalid XML`. Entities are never resolved |
| Request larger than 10,000 bytes | HTTP 413, `Request body too large` |

## The WSDL, part by part

A WSDL describes a SOAP service in XML, so a client can call it without reading its code. The first three parts say **what** the service does; the last two say **how** and **where** to call it.

| Part | Question | In this contract |
| --- | --- | --- |
| `types` | What does the data look like? | An XML Schema with two elements: `GetExchangeRate` (`base` and `quote`, both `xsd:string`) and `GetExchangeRateResponse` (`rate`, `xsd:decimal`) |
| `message` | What travels in each direction? | `RateRequest` carries the first element and `RateResponse` the second |
| `portType` | Which operations exist? | `ExchangeRatePortType` has one operation, `GetExchangeRate`: `RateRequest` goes in, `RateResponse` comes out. It is like an interface |
| `binding` | How is it sent? | `ExchangeRateBinding` uses SOAP over HTTP, style `document` and use `literal`: the body is exactly the XML of `types`. It also sets the `SOAPAction` |
| `service` | Where is it? | `ExchangeRateService` has the port `ExchangeRatePort`, which joins the binding with the address `http://localhost:4003/soap` |

They are linked by name: `service` → `binding` → `portType` → `message` → `types`. The prefix `tns` is the namespace of the contract, `urn:inventory:exchange`.

The `soap` package reads the same WSDL on both sides. The server uses it to parse the request and write the response, and the client uses it to create the method `GetExchangeRateAsync`.

`apps/soap/wsdl/exchange-rate.wsdl` is a copy of the contract in this folder. A test checks that both are equal.

## When the service does not answer

The client waits 2 seconds for the WSDL and 2 seconds for the operation. If the service is down, too slow or answers a fault, `getExchangeRate` returns `null`: the page shows the original price in USD and "Not available right now" in place of the price in euros.
