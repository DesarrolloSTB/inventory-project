# SOAP exchange rate

Send a SOAP 1.1 request to the address in [exchange-rate.wsdl](./exchange-rate.wsdl). Use `Content-Type: text/xml; charset=utf-8` and `SOAPAction: "urn:inventory:exchange:GetExchangeRate"`.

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

The WSDL is available at `/exchange?wsdl`. The SOAP operation endpoint is `/soap` as specified by the WSDL. The request fields are `base` and `quote`.

A successful HTTP 200 response contains `ex:GetExchangeRateResponse` with a decimal `ex:rate`, for example `0.90` for the simulated USD/EUR fixture. The rate expresses units of the quote currency per unit of the base currency. Unsupported currency pairs return a SOAP Client fault. Bound XML request size and disable external entity resolution.
