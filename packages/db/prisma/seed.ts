import { hash } from "bcryptjs";
import { prisma } from "../src/index";
import { CATEGORIES, PRODUCTS, RECENT_MOVEMENTS, SUPPLIERS } from "./seed-data";

const BCRYPT_ROUNDS = 12; // MON-02 in docs/security/owasp-matrix.md
const OPENING_DAYS_AGO = 10;

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing: copy .env.example to .env and set it`);
  return value;
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main() {
  // Never touch a database that already has data.
  if ((await prisma.user.count()) > 0) {
    console.log("seed: the database already has users, nothing to do");
    return;
  }

  const adminHash = await hash(requiredEnv("SEED_ADMIN_PASSWORD"), BCRYPT_ROUNDS);
  const operatorHash = await hash(requiredEnv("SEED_OPERATOR_PASSWORD"), BCRYPT_ROUNDS);

  // One transaction: if any insert fails, nothing is saved.
  await prisma.$transaction(async (tx) => {
    const admin = await tx.user.create({
      data: { email: "admin@inventory.example", name: "Demo Admin", passwordHash: adminHash, role: "ADMIN" },
    });
    const operator = await tx.user.create({
      data: { email: "operator@inventory.example", name: "Demo Operator", passwordHash: operatorHash },
    });
    // Author of the webhook movements (IP-40). Nobody can sign in with it: it is
    // not active and "!" is not a bcrypt hash.
    await tx.user.create({
      data: { email: "webhook@inventory.example", name: "Supplier webhook", passwordHash: "!", active: false },
    });
    await tx.category.createMany({ data: CATEGORIES.map((name) => ({ name })) });
    await tx.supplier.createMany({ data: SUPPLIERS });
    const categories = await tx.category.findMany();
    const suppliers = await tx.supplier.findMany();

    for (const [sku, name, price, minStock, category, supplier, opening] of PRODUCTS) {
      const recent = RECENT_MOVEMENTS.filter(([movementSku]) => movementSku === sku);
      // Stock is always the sum of its movements, never a number written by hand.
      const stock = recent.reduce((sum, [, type, qty]) => sum + (type === "IN" ? qty : -qty), opening);

      await tx.product.create({
        data: {
          sku,
          name,
          price,
          minStock,
          stock,
          categoryId: categories.find((c) => c.name === category)!.id,
          supplierId: suppliers.find((s) => s.name === supplier)!.id,
          movements: {
            create: [
              { type: "IN", quantity: opening, reason: "Opening stock", userId: admin.id, createdAt: daysAgo(OPENING_DAYS_AGO) },
              ...recent.map(([, type, quantity, days, reason]) => ({
                type,
                quantity,
                reason,
                userId: operator.id,
                createdAt: daysAgo(days),
              })),
            ],
          },
        },
      });
    }
  }, { timeout: 60_000 }); // the default is 5 s, too short for a remote database

  console.log(`seed: ${PRODUCTS.length} products and ${PRODUCTS.length + RECENT_MOVEMENTS.length} movements created`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
