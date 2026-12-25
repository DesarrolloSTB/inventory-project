import { revalidateTag } from "next/cache";
import { createSchema } from "graphql-yoga";
import { updateMinStockSchema } from "@inventory/schemas";
import type { SessionUser } from "@/lib/authz";
import { HttpError } from "@/lib/errors";
import { getInventorySummary } from "@/modules/dashboard/server";
import { updateProduct } from "@/modules/products/server";

/** Same types as docs/api-contracts/schema.graphql: a test compares them. */
const typeDefs = /* GraphQL */ `
  """
  Calendar date in America/Guayaquil, formatted YYYY-MM-DD.
  """
  type DailyMovement {
    date: String!
    incoming: Int!
    outgoing: Int!
  }

  type InventorySummary {
    activeProducts: Int!
    """
    Decimal amount in USD.
    """
    inventoryValue: String!
    lowStockProducts: Int!
    """
    Seven local dates, oldest first, including days with zero movements.
    """
    movements: [DailyMovement!]!
  }

  type Product {
    id: ID!
    sku: String!
    name: String!
    minStock: Int!
    stock: Int!
    price: String!
  }

  type Query {
    inventorySummary: InventorySummary!
  }

  type Mutation {
    updateMinStock(productId: ID!, minStock: Int!): Product!
  }
`;

/** The route puts the signed-in user in the context. */
export const schema = createSchema<{ user: SessionUser }>({
  typeDefs,
  resolvers: {
    Query: {
      inventorySummary: () => getInventorySummary(),
    },
    Mutation: {
      updateMinStock: async (_parent, args, { user }) => {
        if (user.role !== "ADMIN") throw new HttpError(403, "Not allowed");
        const { productId, minStock } = updateMinStockSchema.parse(args);
        const product = await updateProduct(productId, { minStock });
        revalidateTag("products", "max"); // same as the REST PATCH
        return product;
      },
    },
  },
});
