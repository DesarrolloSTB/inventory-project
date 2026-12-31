import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LowStockAlert, ProductCard } from "@/app/lab/chakra/product-cards";
import { ChakraLabProvider } from "@/app/lab/chakra/provider";
import { MuiLabProvider } from "@/app/lab/mui/provider";
import { SupplierRows } from "@/app/lab/mui/supplier-table";

const mouse = { id: "1", sku: "SKU-002", name: "Wireless mouse", price: "19.90", stock: 5 };
const cable = { id: "2", sku: "SKU-001", name: "USB-C cable", price: "8.50", stock: 6 };

describe("Chakra UI demo (IP-34)", () => {
  it("marks only the products that reach the limit", () => {
    const card = (product: typeof mouse) =>
      renderToStaticMarkup(<ChakraLabProvider><ProductCard product={product} /></ChakraLabProvider>);
    expect(card(mouse)).toContain("LOW STOCK");
    expect(card(cable)).not.toContain("LOW STOCK");
  });

  it("lists the low products in the alert, and shows no alert without them", () => {
    const alert = (products: (typeof mouse)[]) =>
      renderToStaticMarkup(<ChakraLabProvider><LowStockAlert products={products} /></ChakraLabProvider>);
    expect(alert([mouse, cable])).toContain("Wireless mouse (5)");
    expect(alert([mouse, cable])).not.toContain("USB-C cable");
    expect(alert([cable])).not.toContain("Low stock");
  });
});

describe("Material UI demo (IP-34)", () => {
  it("shows the suppliers, also with empty fields", () => {
    const suppliers = [{ id: "1", name: "TecnoAndes S.A.", email: null, phone: "022345678", createdAt: "2026-12-01T00:00:00Z" }];
    const html = renderToStaticMarkup(
      <MuiLabProvider><table><tbody><SupplierRows suppliers={suppliers} /></tbody></table></MuiLabProvider>,
    );
    expect(html).toContain("TecnoAndes S.A.");
    expect(html).toContain("022345678");
    expect(html.match(/Not set/g)).toHaveLength(2);
  });
});
