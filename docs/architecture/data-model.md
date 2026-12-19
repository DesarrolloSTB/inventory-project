# Relational data model

[Jira IP-9](https://brunosapedro123.atlassian.net/browse/IP-9) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13238274)

## Entity relationship model

Five tables; PostgreSQL 16 with Prisma; categories and suppliers each have many products, products and users each have many movements. Each product has one category and supplier. A webhook movement is attributed to an explicitly configured service user (one of the existing User records); no sixth table.

```mermaid
erDiagram
  CATEGORY ||--o{ PRODUCT : classifies
  SUPPLIER ||--o{ PRODUCT : supplies
  PRODUCT ||--o{ MOVEMENT : records
  USER ||--o{ MOVEMENT : registers
```

## Data dictionary

| Entity | Fields and constraints |
| --- | --- |
| User | id UUID PK; email unique; name required; passwordHash required (never exposed); role ADMIN/OPERATOR; active boolean; createdAt timestamp |
| Category | id UUID PK; name unique required; createdAt timestamp |
| Supplier | id UUID PK; name required; email optional; phone optional; ruc optional string (tax ID); createdAt timestamp |
| Product | id UUID PK; sku unique; name required; price decimal(12,2) nonnegative; stock integer nonnegative default 0; minStock integer nonnegative default 0; active boolean; categoryId FK; supplierId FK; createdAt/updatedAt |
| Movement | id UUID PK; productId FK; userId FK; type IN/OUT; quantity positive integer; reason optional string; externalId optional unique for webhook deduplication; createdAt timestamp |

Delete referenced category/supplier/product/user: reject with 409; deactivate products and users to preserve audit history. Opening stock is represented as an IN movement, not an arbitrary edit. Index product category and supplier and index movement product and date. Store audit timestamps in UTC.

RUC and movement reason are optional fields for the forms planned in IP-32 and IP-31. This design preserves five tables and supports existing records and supplier webhook movements. Confirm both fields against the course plan during peer review.

## Proposed schema.prisma

Generator and datasource connection syntax must match installed Prisma version. The models below are the draft for IP-36.

```prisma
enum Role {
  ADMIN
  OPERATOR
}

enum MovementType {
  IN
  OUT
}

model User {
  id           String @id @default(uuid()) @db.Uuid
  email        String @unique
  name         String
  passwordHash String
  role         Role @default(OPERATOR)
  active       Boolean @default(true)
  createdAt    DateTime @default(now())
  movements    Movement[]
}

model Category {
  id        String @id @default(uuid()) @db.Uuid
  name      String @unique
  createdAt DateTime @default(now())
  products  Product[]
}

model Supplier {
  id        String @id @default(uuid()) @db.Uuid
  name      String
  email     String?
  phone     String?
  ruc       String?
  createdAt DateTime @default(now())
  products  Product[]
}

model Product {
  id         String @id @default(uuid()) @db.Uuid
  sku        String @unique
  name       String
  price      Decimal @db.Decimal(12, 2)
  stock      Int @default(0)
  minStock   Int @default(0)
  active     Boolean @default(true)
  categoryId String @db.Uuid
  supplierId String @db.Uuid
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  supplier   Supplier @relation(fields: [supplierId], references: [id], onDelete: Restrict)
  movements  Movement[]
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  @@index([categoryId])
  @@index([supplierId])
}

model Movement {
  id         String @id @default(uuid()) @db.Uuid
  productId  String @db.Uuid
  userId     String @db.Uuid
  type       MovementType
  quantity   Int
  reason     String?
  externalId String? @unique
  createdAt  DateTime @default(now())
  product    Product @relation(fields: [productId], references: [id], onDelete: Restrict)
  user       User @relation(fields: [userId], references: [id], onDelete: Restrict)
  @@index([productId, createdAt])
  @@index([createdAt])
}
```

## Atomic stock rule

Validate quantity > 0 and authenticated role. In prisma.$transaction, OUT uses updateMany with filter id, active=true, stock >= quantity and atomic decrement; if count=0 return 404 for missing product or 409 for inactive/insufficient stock. IN increments active product stock. Insert movement in same transaction. Unique externalId prevents webhook duplicates; a duplicate rolls back stock change. Emit events only after commit. No direct stock updates in product PATCH.

Planned verification covers exact depletion to zero, insufficient stock, concurrent exits, duplicate webhooks, rollback on movement insertion failure and foreign-key deletion conflicts.
