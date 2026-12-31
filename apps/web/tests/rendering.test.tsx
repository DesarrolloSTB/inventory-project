import { renderToStaticMarkup } from "react-dom/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it, vi } from "vitest";
import { RenderBadge } from "@/components/render-badge";
import { PublicProductGrid } from "@/modules/products";
import { config } from "@/proxy";

vi.mock("@/auth", () => ({ auth: (handler: unknown) => handler }));

const cable = { id: "1", sku: "SKU-001", name: "USB-C cable", price: "8.50", stock: 6 };

describe("RenderBadge (ADR-0007)", () => {
  it("shows the strategy and the time of Ecuador with seconds", () => {
    const html = renderToStaticMarkup(<RenderBadge strategy="ISR" generatedAt="2026-12-26T02:30:05.000Z" />);
    expect(html).toContain("ISR");
    expect(html).toContain('dateTime="2026-12-26T02:30:05.000Z"');
    expect(html).toContain("25 Dec 2026, 21:30:05");
  });

  it("shows only the strategy while there is no data", () => {
    expect(renderToStaticMarkup(<RenderBadge strategy="CSR" />)).not.toContain("<time");
  });
});

describe("public catalog", () => {
  it("shows the public fields, and says when some products are missing", () => {
    const html = (total: number) =>
      renderToStaticMarkup(<PublicProductGrid products={{ items: [cable], page: 1, pageSize: 100, total }} />);
    expect(html(1)).toContain("USB-C cable");
    expect(html(1)).toContain("$8.50");
    expect(html(1)).not.toContain("Showing the first");
    expect(html(2)).toContain("Showing the first 1 of 2 products.");
  });
});

describe("access to the five routes", () => {
  const needsSession = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

  it.each(["/about", "/catalog", "/catalog-static"])("%s is public", (url) => {
    expect(needsSession(url)).toBe(false);
  });

  it.each(["/dashboard", "/products"])("%s goes through the proxy", (url) => {
    expect(needsSession(url)).toBe(true);
  });
});
