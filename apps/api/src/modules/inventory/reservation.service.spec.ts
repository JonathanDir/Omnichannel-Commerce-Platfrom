import { ConflictException, ForbiddenException } from "@nestjs/common";
import { ReservationService } from "./reservation.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("ReservationService", () => {
  const auth: AuthContext = { tenantId: "tenant-a", userId: "staff-a", role: "inventory_staff" };
  let tx: Record<string, any>;
  let database: Record<string, any>;
  let service: ReservationService;
  const input = { quantity: 3, reference: "ORDER-1", idempotencyKey: "reservation-key-01" };

  beforeEach(() => {
    tx = {
      $queryRaw: jest.fn(),
      stockReservation: { findFirst: jest.fn().mockResolvedValue(null), findUnique: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ id: "reservation-a", state: "ACTIVE", quantity: 3 }), update: jest.fn() },
      stockBalance: { upsert: jest.fn().mockResolvedValue({ onHand: 10, reserved: 2, buffer: 2 }), update: jest.fn().mockResolvedValue({ onHand: 10, reserved: 5, buffer: 2 }), findUnique: jest.fn() },
      stockMovement: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ id: "movement-a" }) },
      auditEvent: { create: jest.fn() }, outboxEvent: { create: jest.fn() },
    };
    database = {
      product: { findFirst: jest.fn().mockResolvedValue({ id: "product-a", masterSku: "SKU-1" }) },
      stockPool: { findFirst: jest.fn().mockResolvedValue({ id: "pool-a" }) },
      $transaction: jest.fn((callback: (value: typeof tx) => unknown) => callback(tx)),
    };
    service = new ReservationService({ client: database } as unknown as PrismaService);
  });

  it("reserves available units and records movement, audit, and outbox", async () => {
    await expect(service.reserve(auth, "product-a", input)).resolves.toMatchObject({ duplicate: false, state: "ACTIVE", quantity: 3, available: 3 });
    expect(tx.stockBalance.update).toHaveBeenCalled();
    expect(tx.stockMovement.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: "RESERVATION", quantity: 3 }) }));
    expect(tx.auditEvent.create).toHaveBeenCalled();
    expect(tx.outboxEvent.create).toHaveBeenCalled();
  });

  it("rejects a reservation larger than available stock", async () => {
    tx.stockBalance.upsert.mockResolvedValue({ onHand: 10, reserved: 5, buffer: 3 });
    await expect(service.reserve(auth, "product-a", { ...input, quantity: 3 })).rejects.toBeInstanceOf(ConflictException);
    expect(tx.stockReservation.create).not.toHaveBeenCalled();
  });

  it("returns the prior reservation on identical idempotent retries", async () => {
    tx.stockReservation.findFirst.mockResolvedValue({ id: "reservation-old", productId: "product-a", poolId: "pool-a", quantity: 3, reference: "ORDER-1", state: "ACTIVE" });
    await expect(service.reserve(auth, "product-a", input)).resolves.toMatchObject({ duplicate: true, reservationId: "reservation-old" });
    expect(tx.stockBalance.update).not.toHaveBeenCalled();
  });

  it("denies reservation writes to roles without inventory permission", async () => {
    await expect(service.reserve({ ...auth, role: "agent" }, "product-a", input)).rejects.toBeInstanceOf(ForbiddenException);
    expect(database.$transaction).not.toHaveBeenCalled();
  });
});
