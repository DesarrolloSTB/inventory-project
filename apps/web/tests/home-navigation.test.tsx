import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { QueryProvider } from "@/components/providers/query-provider";
import { AssistantWidget } from "@/modules/ai";

const mockPath = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => mockPath.current }));

describe("Home and public catalog navigation", () => {
  it("links to sign-in and the public catalog from home", () => {
    mockPath.current = "/";
    const html = renderToStaticMarkup(<Home />);
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/catalog"');
    expect(html).toContain('href="/catalog-static"');
    expect(html).toContain('href="/about"');
  });

  it("shows the public assistant widget only on catalog routes", () => {
    for (const path of ["/catalog", "/catalog-static"]) {
      mockPath.current = path;
      const html = renderToStaticMarkup(
        <QueryProvider>
          <AssistantWidget endpoint="/api/public/ai/chat" mode="public" />
        </QueryProvider>,
      );
      expect(html).toContain("Need help? Open assistant");
    }

    mockPath.current = "/about";
    const aboutHtml = renderToStaticMarkup(
      <QueryProvider>
        <AssistantWidget endpoint="/api/public/ai/chat" mode="public" />
      </QueryProvider>,
    );
    expect(aboutHtml).toBe("");
  });
});
