CREATE TYPE "ReservationState" AS ENUM ('ACTIVE', 'RELEASED', 'FULFILLED');

CREATE TABLE "StockReservation" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "poolId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "state" "ReservationState" NOT NULL DEFAULT 'ACTIVE',
  "idempotencyKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StockReservation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StockReservation_quantity_check" CHECK ("quantity" > 0),
  CONSTRAINT "StockReservation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "StockReservation_tenantId_productId_fkey" FOREIGN KEY ("tenantId", "productId") REFERENCES "Product"("tenantId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "StockReservation_tenantId_poolId_fkey" FOREIGN KEY ("tenantId", "poolId") REFERENCES "StockPool"("tenantId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "StockReservation_tenantId_actorId_fkey" FOREIGN KEY ("tenantId", "actorId") REFERENCES "User"("tenantId", "id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "StockReservation_tenantId_id_key" ON "StockReservation"("tenantId", "id");
CREATE UNIQUE INDEX "StockReservation_tenantId_idempotencyKey_key" ON "StockReservation"("tenantId", "idempotencyKey");
CREATE UNIQUE INDEX "StockReservation_tenantId_reference_productId_poolId_key" ON "StockReservation"("tenantId", "reference", "productId", "poolId");
CREATE INDEX "StockReservation_tenantId_state_createdAt_idx" ON "StockReservation"("tenantId", "state", "createdAt");
