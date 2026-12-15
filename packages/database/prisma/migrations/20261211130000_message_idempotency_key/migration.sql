ALTER TABLE "Message" ADD COLUMN "idempotencyKey" TEXT;

CREATE UNIQUE INDEX "Message_tenantId_idempotencyKey_key"
ON "Message"("tenantId", "idempotencyKey");
