import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";
import type { CreateReservationDto, FinalizeReservationDto } from "./reservation.dto";

const canManageInventory = (role: string) => ["owner", "admin", "manager", "inventory_staff"].includes(role);

@Injectable()
export class ReservationService {
  constructor(private readonly prisma: PrismaService) {}

  async list(auth: AuthContext, state?: string) {
    const normalized = state?.toUpperCase();
    if (normalized && !["ACTIVE", "RELEASED", "FULFILLED"].includes(normalized)) throw new BadRequestException("Filter status reservasi tidak dikenal.");
    const data = await this.prisma.client.stockReservation.findMany({
      where: { tenantId: auth.tenantId, ...(normalized ? { state: normalized as "ACTIVE" | "RELEASED" | "FULFILLED" } : {}) },
      include: { product: { select: { masterSku: true, name: true } }, pool: { select: { code: true, name: true } }, actor: { select: { name: true } } },
      orderBy: { createdAt: "desc" }, take: 200,
    });
    return { data };
  }

  async reserve(auth: AuthContext, productId: string, input: CreateReservationDto) {
    if (!canManageInventory(auth.role)) throw new ForbiddenException("Peran ini tidak dapat membuat reservasi stok.");
    const product = await this.prisma.client.product.findFirst({ where: { id: productId, tenantId: auth.tenantId }, select: { id: true, masterSku: true } });
    if (!product) throw new NotFoundException("Produk tidak ditemukan.");
    const pool = input.poolId
      ? await this.prisma.client.stockPool.findFirst({ where: { id: input.poolId, tenantId: auth.tenantId }, select: { id: true } })
      : await this.prisma.client.stockPool.findFirst({ where: { tenantId: auth.tenantId, isDefault: true }, select: { id: true } });
    if (!pool) throw new NotFoundException("Stock pool tidak ditemukan.");
    const reference = input.reference.trim();
    if (!reference) throw new BadRequestException("Referensi reservasi wajib diisi.");

    return this.prisma.client.$transaction(async (tx) => {
      await tx.$queryRaw`WITH lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${auth.tenantId}), hashtext(${product.id + ":" + pool.id}))) SELECT 1::int AS locked FROM lock`;
      const prior = await tx.stockReservation.findFirst({ where: { tenantId: auth.tenantId, idempotencyKey: input.idempotencyKey } });
      if (prior) {
        if (prior.productId !== product.id || prior.poolId !== pool.id || prior.quantity !== input.quantity || prior.reference !== reference || prior.state !== "ACTIVE") throw new ConflictException("Kunci idempotensi sudah digunakan untuk reservasi yang berbeda atau sudah ditutup.");
        return { duplicate: true, reservationId: prior.id, state: prior.state, quantity: prior.quantity };
      }
      const existing = await tx.stockReservation.findUnique({ where: { tenantId_reference_productId_poolId: { tenantId: auth.tenantId, reference, productId: product.id, poolId: pool.id } } });
      if (existing) {
        if (existing.state === "ACTIVE" && existing.quantity === input.quantity) return { duplicate: true, reservationId: existing.id, state: existing.state, quantity: existing.quantity };
        throw new ConflictException("Referensi ini sudah pernah dipakai untuk reservasi produk tersebut.");
      }
      const balance = await tx.stockBalance.upsert({
        where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id } },
        update: {}, create: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id, onHand: 0, reserved: 0, buffer: 0, version: 0 },
      });
      const available = balance.onHand - balance.reserved - balance.buffer;
      if (input.quantity > available) throw new ConflictException("Stok tersedia tidak cukup untuk reservasi ini.");
      const updated = await tx.stockBalance.update({ where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id } }, data: { reserved: { increment: input.quantity }, version: { increment: 1 } } });
      const reservation = await tx.stockReservation.create({ data: { tenantId: auth.tenantId, productId: product.id, poolId: pool.id, actorId: auth.userId, reference, quantity: input.quantity, idempotencyKey: input.idempotencyKey } });
      await tx.stockMovement.create({ data: { tenantId: auth.tenantId, productId: product.id, poolId: pool.id, actorId: auth.userId, type: "RESERVATION", quantity: input.quantity, reference, reason: `Reservasi ${reference}`, idempotencyKey: `reserve:${input.idempotencyKey}` } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inventory.reserved", resource: "reservation", resourceId: reservation.id, after: { reference, quantity: input.quantity, available: updated.onHand - updated.reserved - updated.buffer } } });
      await tx.outboxEvent.create({ data: { tenantId: auth.tenantId, aggregateType: "stock_reservation", aggregateId: reservation.id, eventType: "inventory.reserved", idempotencyKey: `reservation:${auth.tenantId}:${input.idempotencyKey}`, payload: { reservationId: reservation.id, productId: product.id, poolId: pool.id, quantity: input.quantity } } });
      return { duplicate: false, reservationId: reservation.id, state: reservation.state, quantity: reservation.quantity, available: updated.onHand - updated.reserved - updated.buffer };
    }, { isolationLevel: "Serializable" });
  }

  async finalize(auth: AuthContext, reservationId: string, input: FinalizeReservationDto, operation: "release" | "fulfill") {
    if (!canManageInventory(auth.role)) throw new ForbiddenException("Peran ini tidak dapat menyelesaikan reservasi stok.");
    const reservation = await this.prisma.client.stockReservation.findFirst({ where: { id: reservationId, tenantId: auth.tenantId } });
    if (!reservation) throw new NotFoundException("Reservasi tidak ditemukan.");
    const movementKey = `${operation}:${input.idempotencyKey}`;
    return this.prisma.client.$transaction(async (tx) => {
      await tx.$queryRaw`WITH lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${auth.tenantId}), hashtext(${reservation.productId + ":" + reservation.poolId}))) SELECT 1::int AS locked FROM lock`;
      const prior = await tx.stockMovement.findUnique({ where: { tenantId_idempotencyKey: { tenantId: auth.tenantId, idempotencyKey: movementKey } } });
      if (prior) {
        if (prior.productId !== reservation.productId || prior.poolId !== reservation.poolId || prior.reference !== reservation.reference) throw new ConflictException("Kunci idempotensi sudah digunakan untuk operasi yang berbeda.");
        return { duplicate: true, reservationId: reservation.id, state: reservation.state, movementId: prior.id };
      }
      const current = await tx.stockReservation.findUnique({ where: { tenantId_id: { tenantId: auth.tenantId, id: reservationId } } });
      if (!current || current.state !== "ACTIVE") throw new ConflictException("Reservasi ini tidak lagi aktif.");
      const balance = await tx.stockBalance.findUnique({ where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: reservation.poolId, productId: reservation.productId } } });
      if (!balance || balance.reserved < reservation.quantity || (operation === "fulfill" && balance.onHand < reservation.quantity)) throw new ConflictException("Saldo stok tidak cocok dengan reservasi aktif; lakukan rekonsiliasi sebelum melanjutkan.");
      const updated = await tx.stockBalance.update({
        where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: reservation.poolId, productId: reservation.productId } },
        data: { reserved: { decrement: reservation.quantity }, ...(operation === "fulfill" ? { onHand: { decrement: reservation.quantity } } : {}), version: { increment: 1 } },
      });
      const state = operation === "release" ? "RELEASED" : "FULFILLED";
      await tx.stockReservation.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: reservation.id } }, data: { state } });
      const movement = await tx.stockMovement.create({ data: { tenantId: auth.tenantId, productId: reservation.productId, poolId: reservation.poolId, actorId: auth.userId, type: operation === "release" ? "RELEASE" : "FULFILLMENT", quantity: operation === "release" ? -reservation.quantity : -reservation.quantity, reference: reservation.reference, reason: input.reason?.trim() || `${operation === "release" ? "Lepas" : "Penuhi"} reservasi ${reservation.reference}`, idempotencyKey: movementKey } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: `inventory.reservation_${operation}`, resource: "reservation", resourceId: reservation.id, before: { state: reservation.state }, after: { state, onHand: updated.onHand, reserved: updated.reserved } } });
      await tx.outboxEvent.create({ data: { tenantId: auth.tenantId, aggregateType: "stock_reservation", aggregateId: reservation.id, eventType: `inventory.reservation_${operation}`, idempotencyKey: `reservation:${auth.tenantId}:${movementKey}`, payload: { reservationId: reservation.id, movementId: movement.id, operation, quantity: reservation.quantity } } });
      return { duplicate: false, reservationId: reservation.id, state, movementId: movement.id, onHand: updated.onHand, reserved: updated.reserved, available: updated.onHand - updated.reserved - updated.buffer };
    }, { isolationLevel: "Serializable" });
  }
}
