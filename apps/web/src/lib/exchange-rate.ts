import { createClientAsync } from "soap";
import { z } from "zod";

const SOAP_URL = process.env.SOAP_URL ?? "http://localhost:4003";
const TIMEOUT_MS = 2000;

// GetExchangeRateResponse of docs/api-contracts/exchange-rate.wsdl
const responseSchema = z.object({ rate: z.coerce.number().positive() });

/**
 * Asks the SOAP service (apps/soap) how many units of `quote` are 1 unit of `base`.
 * Returns null when the service is down, too slow or answers a Fault, so the
 * page can still show the original price. Server only.
 */
export async function getExchangeRate(base: string, quote: string, serviceUrl = SOAP_URL): Promise<number | null> {
  try {
    const client = await createClientAsync(`${serviceUrl}/exchange?wsdl`, {
      endpoint: `${serviceUrl}/soap`,
      wsdl_options: { timeout: TIMEOUT_MS },
    });
    const [response] = await client.GetExchangeRateAsync({ base, quote }, { timeout: TIMEOUT_MS });
    return responseSchema.parse(response).rate;
  } catch (error) {
    console.warn(`Exchange rate ${base}/${quote} not available:`, error instanceof Error ? error.message : error);
    return null;
  }
}
