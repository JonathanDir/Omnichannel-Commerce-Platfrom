import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";
import type { UpdateOrderStatusDto } from "./update-order.dto";

const states = ["PAID", "PROCESSING", "SHIPPED", "CANCELLED"] as const;
type OrderState = (typeof states)[number];

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(auth: AuthContext, status?: string, channel?: string, from?: string, to?: string, customer?: string) {
    if (!["owner", "admin", "manager"].includes(auth.role)) throw new ForbiddenException("Role ini tidak memiliki izin membaca daftar pesanan.");
    let normalizedStatus: OrderState | undefined;
    if (status) {
      const candidate = status.toUpperCase();
      if (!states.includes(candidate as OrderState)) throw new BadRequestException("Filter status pesanan tidak dikenal.");
      normalizedStatus = candidate as OrderState;
    }
    const normalizedChannel = channel?.trim().toUpperCase();
    if (normalizedChannel && !["SHOPEE", "TOKOPEDIA", "TIKTOK_SHOP", "BLIBLI"].includes(normalizedChannel)) throw new BadRequestException("Filter kanal tidak dikenal.");
    const start = from ? new Date(from) : undefined;
    const end = to ? new Date(`${to}T23:59:59.999Z`) : undefined;
    if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) throw new BadRequestException("Rentang tanggal pesanan tidak valid.");

    const rows = await this.prisma.client.order.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(normalizedStatus ? { status: normalizedStatus } : {}),
        ...(normalizedChannel ? { store: { channel: normalizedChannel as "SHOPEE" | "TOKOPEDIA" | "TIKTOK_SHOP" | "BLIBLI" } } : {}),
        ...(customer?.trim() ? { customer: { contains: customer.trim(), mode: "insensitive" } } : {}),
        ...((start || end) ? { placedAt: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } } : {}),
      },
      include: { store: { select: { channel: true, displayName: true, state: true } }, lines: { include: { product: { select: { masterSku: true, name: true } } } }, statusHistory: { orderBy: { updatedAt: "asc" } } },
      orderBy: { placedAt: "desc" },
      take: 200,
    });
    return { mode: "WORKSPACE_DATA", data: rows.map((order) => ({ ...order, total: Number(order.total), lines: order.lines.map((line) => ({ ...line, unitPrice: Number(line.unitPrice) })) })) };
  }

  async detail(auth: AuthContext, orderId: string) {
    if (!["owner", "admin", "manager"].includes(auth.role)) throw new ForbiddenException("Role ini tidak memiliki izin membaca detail pesanan.");
    const order = await this.prisma.client.order.findFirst({
      where: { tenantId: auth.tenantId, OR: [{ id: orderId }, { externalId: orderId }] },
      include: { store: { select: { channel: true, displayName: true, state: true } }, lines: { include: { product: { select: { masterSku: true, name: true, variant: true } }, listing: { select: { externalId: true, sellerSku: true } } } }, statusHistory: { orderBy: { updatedAt: "asc" } } },
    });
    if (!order) throw new NotFoundException("Pesanan tidak ditemukan.");
    return { mode: "WORKSPACE_DATA", data: { ...order, total: Number(order.total), lines: order.lines.map((line) => ({ ...line, unitPrice: Number(line.unitPrice) })) } };
  }

  async updateStatus(auth: AuthContext, orderId: string, input: UpdateOrderStatusDto) {
    if (!["owner", "admin", "manager"].includes(auth.role)) throw new ForbiddenException("Hanya owner, admin, atau manager yang dapat mengubah status pesanan.");
    return this.prisma.client.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { tenantId: auth.tenantId, OR: [{ id: orderId }, { externalId: orderId }] } });
      if (!order) throw new NotFoundException("Pesanan tidak ditemukan.");
      if (order.status === "CANCELLED" && input.status !== "CANCELLED") throw new BadRequestException("Pesanan yang dibatalkan tidak dapat dipulihkan statusnya.");
      if (order.status === input.status) throw new BadRequestException("Status pesanan sudah menggunakan nilai tersebut.");
      const updated = await tx.order.update({
        where: { tenantId_id: { tenantId: auth.tenantId, id: order.id } },
        data: {
          status: input.status,
          ...(input.trackingNumber ? { trackingNumber: input.trackingNumber.trim(), shipmentStatus: "SHIPPED", shippedAt: new Date() } : {}),
          ...(input.status === "SHIPPED" ? { shipmentStatus: "SHIPPED", shippedAt: new Date() } : {}),
          ...(input.status === "PAID" ? { paymentStatus: "PAID" } : {}),
        },
      });
      await tx.orderStatusHistory.create({ data: { tenantId: auth.tenantId, orderId: order.id, status: input.status } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "order.status_changed", resource: "order", resourceId: order.id, reason: input.reason.trim(), before: { status: order.status }, after: { status: updated.status, trackingNumber: updated.trackingNumber } } });
      await tx.outboxEvent.create({ data: { tenantId: auth.tenantId, aggregateType: "order", aggregateId: order.id, eventType: "order.status_changed", idempotencyKey: `order-status:${order.id}:${input.status}:${Date.now()}`, payload: { orderId: order.id, externalId: order.externalId, status: updated.status, reason: input.reason.trim() } } });
      return { mode: "WORKSPACE_DATA", data: { ...updated, total: Number(updated.total) } };
    });
  }

  async summary(auth: AuthContext, from?: string, to?: string, channel?: string) {
    if (!["owner", "admin", "manager"].includes(auth.role)) throw new ForbiddenException("Role ini tidak memiliki izin membaca ringkasan pesanan.");
    const start = from ? new Date(from) : undefined;
    const end = to ? new Date(`${to}T23:59:59.999Z`) : undefined;
    if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) throw new BadRequestException("Rentang tanggal ringkasan tidak valid.");
    const normalizedChannel = channel?.trim().toUpperCase();
    const where = {
      tenantId: auth.tenantId,
      ...((start || end) ? { placedAt: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } } : {}),
      ...(normalizedChannel ? { store: { channel: normalizedChannel as "SHOPEE" | "TOKOPEDIA" | "TIKTOK_SHOP" | "BLIBLI" } } : {}),
    };
    const [aggregate, paid, processing, shipped, cancelled, inbox, channelRows] = await Promise.all([
      this.prisma.client.order.aggregate({ where: { ...where, status: { in: ["PAID", "PROCESSING", "SHIPPED"] } }, _sum: { total: true, itemCount: true }, _count: { _all: true } }),
      this.prisma.client.order.count({ where: { ...where, status: "PAID" } }),
      this.prisma.client.order.count({ where: { ...where, status: "PROCESSING" } }),
      this.prisma.client.order.count({ where: { ...where, status: "SHIPPED" } }),
      this.prisma.client.order.count({ where: { ...where, status: "CANCELLED" } }),
      this.prisma.client.conversation.count({ where: { tenantId: auth.tenantId, status: { not: "RESOLVED" } } }),
      this.prisma.client.order.groupBy({ by: ["storeId"], where, _sum: { total: true }, _count: { _all: true } }),
    ]);
    const storeIds = channelRows.map((row) => row.storeId);
    const stores = storeIds.length ? await this.prisma.client.store.findMany({ where: { tenantId: auth.tenantId, id: { in: storeIds } }, select: { id: true, channel: true, displayName: true } }) : [];
    const gmv = Number(aggregate._sum.total ?? 0);
    const count = aggregate._count._all;
    return {
      source: "WORKSPACE_DATA",
      gmv,
      orderCount: count,
      unitsSold: aggregate._sum.itemCount ?? 0,
      averageOrderValue: count ? Math.round(gmv / count) : 0,
      byStatus: { paid, processing, shipped, cancelled },
      openConversations: inbox,
      byChannel: channelRows.map((row) => ({ store: stores.find((store) => store.id === row.storeId), gmv: Number(row._sum.total ?? 0), orderCount: row._count._all })),
    };
  }
}
