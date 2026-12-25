import { createExchangeRateServer } from "./server";

const PORT = 4003; // same port as the soap:address of the WSDL

createExchangeRateServer().listen(PORT, () => {
  console.log(`exchange-rate service listening, WSDL at http://localhost:${PORT}/exchange?wsdl`);
});
