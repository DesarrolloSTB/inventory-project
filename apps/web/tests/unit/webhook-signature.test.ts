import { describe, expect, it } from "vitest";
import { isValidSignature, sign } from "@/lib/webhook-signature";

const secret = "test-secret";
const now = 1_800_000_000;
const body = Buffer.from('{"eventId":"delivery-1","quantity":10}');

function headers(timestamp = String(now), signature = sign(secret, timestamp, body).toString("hex")) {
  return new Headers({ "X-Webhook-Timestamp": timestamp, "X-Webhook-Signature": signature });
}

describe("isValidSignature", () => {
  it("matches a signature made with openssl", () => {
    // printf '%s' '1800000000.{"eventId":"delivery-1","quantity":10}' | openssl dgst -sha256 -hmac test-secret
    const signature = "9307169014efad8c780c010335328104fa35f2a213135b78e54e9454fc265cb8";
    expect(isValidSignature(secret, headers(String(now), signature), body, now)).toBe(true);
  });

  it("rejects a changed body and another secret", () => {
    const changed = Buffer.from('{"eventId":"delivery-1","quantity":99}');
    expect(isValidSignature(secret, headers(), changed, now)).toBe(false);
    expect(isValidSignature("other-secret", headers(), body, now)).toBe(false);
  });

  it("accepts 300 seconds of difference and rejects 301, before or after", () => {
    for (const [difference, valid] of [[300, true], [-300, true], [301, false], [-301, false]] as const) {
      const timestamp = String(now + difference);
      expect(isValidSignature(secret, headers(timestamp), body, now)).toBe(valid);
    }
  });

  it("does not accept an old signature with a new timestamp", () => {
    const old = sign(secret, String(now - 1000), body).toString("hex");
    expect(isValidSignature(secret, headers(String(now), old), body, now)).toBe(false);
  });

  it("rejects missing or malformed headers", () => {
    expect(isValidSignature(secret, new Headers(), body, now)).toBe(false);
    expect(isValidSignature(secret, headers("soon"), body, now)).toBe(false);
    expect(isValidSignature(secret, headers(String(now), "abc"), body, now)).toBe(false);
  });
});
