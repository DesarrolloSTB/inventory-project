import { describe, expect, it } from "vitest";
import { ApiError } from "../src/lib/api-client";
import { errorMessage } from "../src/lib/error-message";

describe("errorMessage", () => {
  it("hides the browser text of a network error", () => {
    expect(errorMessage(new TypeError("Failed to fetch"))).toBe("Could not reach the server. Try again.");
  });

  it("hides the details of a 5xx and shows the request id", () => {
    const message = errorMessage(new ApiError(500, "relation \"Product\" does not exist", { requestId: "abc-1" }));
    expect(message).toBe("The server had a problem. Try again in a moment. (ref. abc-1)");
  });

  it("keeps the message of a 4xx, which the user can fix", () => {
    expect(errorMessage(new ApiError(409, "A product with SKU A-1 already exists"))).toBe(
      "A product with SKU A-1 already exists",
    );
  });
});
