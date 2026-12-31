"use client";

import { Alert, Badge, Button, Card, HStack, SimpleGrid, Skeleton, Text } from "@chakra-ui/react";
import type { Page, Product } from "@inventory/schemas";
import { useQuery } from "@tanstack/react-query";
import { getJson } from "@/lib/api-client";
import { errorMessage } from "@/lib/error-message";

/** `PublicProduct` in openapi.yaml. */
export type PublicProduct = Pick<Product, "id" | "sku" | "name" | "price" | "stock">;

/**
 * The public API does not send the minimum stock of each product (ADR-0007),
 * so this demo uses one limit for all of them.
 */
const LOW_STOCK_LIMIT = 5;

function isLow(product: PublicProduct) {
  return product.stock <= LOW_STOCK_LIMIT;
}

export function LowStockAlert({ products }: { products: PublicProduct[] }) {
  const low = products.filter(isLow);
  if (low.length === 0) return null;

  return (
    <Alert.Root status="warning" colorPalette="warning" mb="6">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>Low stock: {low.length} of the products on this page</Alert.Title>
        <Alert.Description color="fg">
          {low.map((product) => `${product.name} (${product.stock})`).join(", ")}
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>
  );
}

export function ProductCard({ product }: { product: PublicProduct }) {
  return (
    <Card.Root size="sm">
      <Card.Header>
        <HStack justify="space-between">
          <Text fontSize="xs" color="fg.muted">
            {product.sku}
          </Text>
          {isLow(product) && (
            <Badge variant="solid" colorPalette="warning">
              LOW STOCK
            </Badge>
          )}
        </HStack>
        <Card.Title as="h2">{product.name}</Card.Title>
      </Card.Header>
      <Card.Body>
        <HStack justify="space-between">
          <Text textStyle="xl" fontWeight="semibold" color="brand.fg">
            ${product.price}
          </Text>
          <Text color="fg.muted">{product.stock} in stock</Text>
        </HStack>
      </Card.Body>
    </Card.Root>
  );
}

export function ProductCards() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["public-products"],
    queryFn: () => getJson<Page<PublicProduct>>("/api/public/products"),
  });

  if (isPending) {
    return (
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="4" role="status" aria-label="Loading products">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} height="32" />
        ))}
      </SimpleGrid>
    );
  }

  if (error) {
    return (
      <Alert.Root role="alert" status="error" colorPalette="error">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>The products could not be loaded</Alert.Title>
          <Alert.Description color="fg">{errorMessage(error)}</Alert.Description>
        </Alert.Content>
        <Button size="sm" colorPalette="brand" onClick={() => refetch()}>
          Try again
        </Button>
      </Alert.Root>
    );
  }

  if (data.items.length === 0) return <Text color="fg.muted">There are no active products yet.</Text>;

  return (
    <>
      <LowStockAlert products={data.items} />
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="4">
        {data.items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </SimpleGrid>
    </>
  );
}
