import Link from "next/link";
import {
  Card, CardContent, CardHeader, CardTitle,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@inventory/ui";
import type { LowStockProduct } from "../server/queries";

export function LowStockList({ products }: { products: LowStockProduct[] }) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle>
          <h2>Low stock products</h2>
        </CardTitle>
        <Link href="/products" className="flex min-h-11 items-center text-primary underline underline-offset-4">
          See products
        </Link>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <p className="text-muted-foreground">Every product is above its minimum stock.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Min</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-mono">{product.sku}</TableCell>
                  <TableCell className="whitespace-normal">{product.name}</TableCell>
                  <TableCell className="text-right font-semibold text-warning">{product.stock}</TableCell>
                  <TableCell className="text-right">{product.minStock}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
