import { ConflictException } from "@nestjs/common";
import { InventoryService } from "./inventory.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("InventoryService.adjust", () => {
  const auth: AuthContext = { tenantId: "tenant-a", userId: "user-a", role: "owner" };
  const input = { delta: 5, reason: "Hitung ulang stok", reference: "SO-12" };
  let transaction: Record<string, any>;
  let database: Record<string, any>;
  let service: InventoryService;

  beforeEach(() => {
    transaction = {
      $queryRaw: jest.fn(),
      stockMovement: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ id: "movement-a" }) },
      stockBalance: {
        upsert: jest.fn().mockResolvedValue({ onHand: 10, reserved: 2, buffer: 3, version: 0 }),
        update: jest.fn().mockResolvedValue({ onHand: 15, reserved: 2, buffer: 3, version: 1 }),
        findUnique: jest.fn(),
      },
      auditEvent: { create: jest.fn() },
      outboxEvent: { create: jest.fn() },
    };
    database = {
      product: { findFirst: jest.fn().mockResolvedValue({ id: "product-a", masterSku: "SKU-1", name: "Produk" }) },
      stockPool: { findFirst: jest.fn().mockResolvedValue({ id: "pool-a" }) },
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) => callback(transaction)),
    };
    service = new InventoryService({ client: database } as unknown as PrismaService);
  });

  it("updates balance, ledger, audit, and outbox in one transaction", async () => {
    const result = await service.adjust(auth, "product-a", "request-key-0001", input);
    expect(result).toMatchObject({ duplicate: false, movementId: "movement-a", onHand: 15, available: 10, version: 1 });
    expect(database.$transaction).toHaveBeenCalledTimes(1);
    expect(transaction.stockMovement.create).toHaveBeenCalledTimes(1);
    expect(transaction.auditEvent.create).toHaveBeenCalledTimes(1);
    expect(transaction.outboxEvent.create).toHaveBeenCalledTimes(1);
  });

  it("rejects a change that would consume reserved or buffered stock", async () => {
    transaction.stockBalance.upsert.mockResolvedValue({ onHand: 10, reserved: 4, buffer: 4, version: 0 });
    await expect(service.adjust(auth, "product-a", "request-key-0002", { ...input, delta: -3 })).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.stockMovement.create).not.toHaveBeenCalled();
  });

  it("returns an existing movement for a repeated identical idempotency key", async () => {
    transaction.stockMovement.findUnique.mockResolvedValue({ id: "movement-existing", productId: "product-a", poolId: "pool-a", quantity: input.delta, reason: input.reason });
    transaction.stockBalance.findUnique.mockResolvedValue({ onHand: 15, reserved: 2, buffer: 3 });
    const result = await service.adjust(auth, "product-a", "request-key-0003", input);
    expect(result).toMatchObject({ duplicate: true, movementId: "movement-existing", available: 10 });
    expect(transaction.stockMovement.create).not.toHaveBeenCalled();
  });

  it("rejects reusing an idempotency key with a different request", async () => {
    transaction.stockMovement.findUnique.mockResolvedValue({ id: "movement-existing", productId: "product-a", poolId: "pool-a", quantity: 1, reason: input.reason });
    await expect(service.adjust(auth, "product-a", "request-key-0004", input)).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.stockMovement.create).not.toHaveBeenCalled();
  });

  it("denies stock writes to roles without configured inventory permission", async () => {
    await expect(service.adjust({ ...auth, role: "agent" }, "product-a", "request-key-0005", input)).rejects.toThrow("staf inventaris");
    expect(database.$transaction).not.toHaveBeenCalled();
  });

  it("changes safety buffer in the same ledger transaction and records audit", async () => {
    transaction.stockBalance.update.mockResolvedValue({ onHand: 10, reserved: 2, buffer: 4, version: 1 });
    const result = await service.setBuffer(auth, "product-a", { buffer: 4, reason: "Batas stok minimum" });
    expect(result).toMatchObject({ sku: "SKU-1", buffer: 4, available: 4 });
    expect(transaction.auditEvent.create).toHaveBeenCalled();
    expect(transaction.outboxEvent.create).toHaveBeenCalled();
  });

  it("rejects a buffer that would make available stock negative", async () => {
    await expect(service.setBuffer(auth, "product-a", { buffer: 9, reason: "Terlalu besar" })).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.stockBalance.update).not.toHaveBeenCalled();
  });
});
