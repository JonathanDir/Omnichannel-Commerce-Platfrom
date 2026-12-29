import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";
import type { AdjustStockDto, SetBufferDto } from "./adjust-stock.dto";

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(auth: AuthContext, poolId?: string) {
    if (!["owner", "admin", "manager", "inventory_staff"].includes(auth.role)) throw new ForbiddenException("Role ini tidak memiliki izin membaca persediaan.");
    const pool = poolId
      ? await this.prisma.client.stockPool.findFirst({ where: { id: poolId, tenantId: auth.tenantId } })
      : await this.prisma.client.stockPool.findFirst({ where: { tenantId: auth.tenantId, isDefault: true } });
    if (!pool) return { data: [], pool: null };

    const products = await this.prisma.client.product.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { masterSku: "asc" },
      include: {
        balances: { where: { tenantId: auth.tenantId, poolId: pool.id } },
        _count: { select: { listings: true } },
      },
    });
    return {
      pool: { id: pool.id, code: pool.code, name: pool.name },
      data: products.map((product) => {
        const balance = product.balances[0];
        const onHand = balance?.onHand ?? 0;
        const reserved = balance?.reserved ?? 0;
        const buffer = balance?.buffer ?? 0;
        return { id: product.id, sku: product.masterSku, name: product.name, variant: product.variant, onHand, reserved, buffer, available: onHand - reserved - buffer, version: balance?.version ?? 0, listingCount: product._count.listings };
      }),
    };
  }

  async listMovements(auth: AuthContext, productId?: string, poolId?: string) {
    if (!["owner", "admin", "manager", "inventory_staff"].includes(auth.role)) throw new ForbiddenException("Role ini tidak memiliki izin membaca riwayat persediaan.");
    const where = { tenantId: auth.tenantId, ...(productId ? { productId } : {}), ...(poolId ? { poolId } : {}) };
    if (productId && !(await this.prisma.client.product.findFirst({ where: { id: productId, tenantId: auth.tenantId }, select: { id: true } }))) throw new NotFoundException("Produk tidak ditemukan.");
    if (poolId && !(await this.prisma.client.stockPool.findFirst({ where: { id: poolId, tenantId: auth.tenantId }, select: { id: true } }))) throw new NotFoundException("Stock pool tidak ditemukan.");
    const data = await this.prisma.client.stockMovement.findMany({
      where,
      include: { product: { select: { masterSku: true, name: true } }, pool: { select: { code: true, name: true } }, actor: { select: { name: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    });
    return { data };
  }

  async adjust(auth: AuthContext, productId: string, idempotencyKey: string | undefined, input: AdjustStockDto) {
    if (!(["owner", "admin", "inventory_staff"].includes(auth.role))) {
      throw new ForbiddenException("Perubahan stok memerlukan peran owner, admin, atau staf inventaris.");
    }
    if (!idempotencyKey || idempotencyKey.length < 12 || idempotencyKey.length > 128) {
      throw new BadRequestException("Header Idempotency-Key wajib diisi dengan 12–128 karakter.");
    }
    if (input.delta === 0) throw new BadRequestException("Jumlah penyesuaian tidak boleh nol.");

    const product = await this.prisma.client.product.findFirst({ where: { id: productId, tenantId: auth.tenantId }, select: { id: true, masterSku: true, name: true } });
    if (!product) throw new NotFoundException("Produk tidak ditemukan.");
    const pool = input.poolId
      ? await this.prisma.client.stockPool.findFirst({ where: { id: input.poolId, tenantId: auth.tenantId }, select: { id: true } })
      : await this.prisma.client.stockPool.findFirst({ where: { tenantId: auth.tenantId, isDefault: true }, select: { id: true } });
    if (!pool) throw new NotFoundException("Stock pool tidak ditemukan.");

    return this.prisma.client.$transaction(async (tx) => {
      await tx.$queryRaw`WITH lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${auth.tenantId}), hashtext(${product.id + ":" + pool.id}))) SELECT 1::int AS locked FROM lock`;
      const previous = await tx.stockMovement.findUnique({ where: { tenantId_idempotencyKey: { tenantId: auth.tenantId, idempotencyKey } } });
      if (previous) {
        if (previous.productId !== product.id || previous.poolId !== pool.id || previous.quantity !== input.delta || previous.reason !== input.reason.trim()) {
          throw new ConflictException("Idempotency-Key ini sudah dipakai untuk penyesuaian stok yang berbeda.");
        }
        const current = await tx.stockBalance.findUnique({ where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id } } });
        return { duplicate: true, movementId: previous.id, onHand: current?.onHand ?? 0, available: current ? current.onHand - current.reserved - current.buffer : 0 };
      }

      const balance = await tx.stockBalance.upsert({
        where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id } },
        update: {},
        create: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id, onHand: 0, reserved: 0, buffer: 0, version: 0 },
      });
      const nextOnHand = balance.onHand + input.delta;
      const nextAvailable = nextOnHand - balance.reserved - balance.buffer;
      if (nextOnHand < 0 || nextAvailable < 0) throw new ConflictException("Penyesuaian ditolak karena stok tersedia akan kurang dari buffer atau reservasi.");

      const updated = await tx.stockBalance.update({
        where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id } },
        data: { onHand: nextOnHand, version: { increment: 1 } },
      });
      const movement = await tx.stockMovement.create({
        data: { tenantId: auth.tenantId, productId: product.id, poolId: pool.id, type: "ADJUSTMENT", quantity: input.delta, reason: input.reason.trim(), reference: input.reference?.trim(), idempotencyKey, actorId: auth.userId },
      });
      await tx.auditEvent.create({
        data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inventory.adjusted", resource: "product", resourceId: product.id, reason: input.reason.trim(), before: { onHand: balance.onHand, reserved: balance.reserved, buffer: balance.buffer }, after: { onHand: updated.onHand, reserved: updated.reserved, buffer: updated.buffer, version: updated.version } },
      });
      await tx.outboxEvent.create({
        data: { tenantId: auth.tenantId, aggregateType: "stock_balance", aggregateId: `${pool.id}:${product.id}`, eventType: "inventory.balance_changed", idempotencyKey: `stock:${auth.tenantId}:${idempotencyKey}`, payload: { movementId: movement.id, productId: product.id, sku: product.masterSku, poolId: pool.id, delta: input.delta, version: updated.version } },
      });

      return { duplicate: false, movementId: movement.id, sku: product.masterSku, onHand: updated.onHand, reserved: updated.reserved, buffer: updated.buffer, available: updated.onHand - updated.reserved - updated.buffer, version: updated.version };
    }, { isolationLevel: "Serializable" });
  }

  async setBuffer(auth: AuthContext, productId: string, input: SetBufferDto) {
    if (!["owner", "admin", "inventory_staff"].includes(auth.role)) throw new ForbiddenException("Peran ini tidak dapat mengubah safety buffer.");
    const product = await this.prisma.client.product.findFirst({ where: { id: productId, tenantId: auth.tenantId }, select: { id: true, masterSku: true } });
    if (!product) throw new NotFoundException("Produk tidak ditemukan.");
    const pool = input.poolId
      ? await this.prisma.client.stockPool.findFirst({ where: { id: input.poolId, tenantId: auth.tenantId }, select: { id: true } })
      : await this.prisma.client.stockPool.findFirst({ where: { tenantId: auth.tenantId, isDefault: true }, select: { id: true } });
    if (!pool) throw new NotFoundException("Stock pool tidak ditemukan.");
    return this.prisma.client.$transaction(async (tx) => {
      await tx.$queryRaw`WITH lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${auth.tenantId}), hashtext(${product.id + ":" + pool.id}))) SELECT 1::int AS locked FROM lock`;
      const balance = await tx.stockBalance.upsert({ where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id } }, update: {}, create: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id, onHand: 0, reserved: 0, buffer: 0, version: 0 } });
      if (balance.onHand - balance.reserved - input.buffer < 0) throw new ConflictException("Safety buffer tidak boleh melebihi stok fisik setelah reservasi.");
      const updated = await tx.stockBalance.update({ where: { tenantId_poolId_productId: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id } }, data: { buffer: input.buffer, version: { increment: 1 } } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inventory.buffer_changed", resource: "product", resourceId: product.id, reason: input.reason.trim(), before: { buffer: balance.buffer }, after: { buffer: updated.buffer, version: updated.version } } });
      await tx.outboxEvent.create({ data: { tenantId: auth.tenantId, aggregateType: "stock_balance", aggregateId: `${pool.id}:${product.id}`, eventType: "inventory.buffer_changed", idempotencyKey: `buffer:${auth.tenantId}:${product.id}:${pool.id}:${updated.version}`, payload: { productId: product.id, sku: product.masterSku, poolId: pool.id, buffer: updated.buffer, version: updated.version } } });
      return { sku: product.masterSku, onHand: updated.onHand, reserved: updated.reserved, buffer: updated.buffer, available: updated.onHand - updated.reserved - updated.buffer, version: updated.version };
    }, { isolationLevel: "Serializable" });
  }
}
