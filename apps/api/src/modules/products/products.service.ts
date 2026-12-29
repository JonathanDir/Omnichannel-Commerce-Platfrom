import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";
import type { CreateProductDto, MapListingDto, UpdateProductDto } from "./product.dto";

const canManage = (role: string) => ["owner", "admin", "manager"].includes(role);

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(auth: AuthContext, search?: string) {
    if (!["owner", "admin", "manager", "inventory_staff"].includes(auth.role)) throw new ForbiddenException("Role ini tidak memiliki izin membaca katalog produk.");
    const products = await this.prisma.client.product.findMany({
      where: { tenantId: auth.tenantId, ...(search?.trim() ? { OR: [{ masterSku: { contains: search.trim(), mode: "insensitive" as const } }, { name: { contains: search.trim(), mode: "insensitive" as const } }] } : {}) },
      orderBy: { masterSku: "asc" },
      include: { listings: { include: { store: { select: { channel: true, displayName: true } } } }, balances: { where: { tenantId: auth.tenantId } } },
      take: 200,
    });
    return { mode: "WORKSPACE_DATA", data: products };
  }

  async create(auth: AuthContext, input: CreateProductDto) {
    if (!canManage(auth.role)) throw new ForbiddenException("Hanya owner, admin, atau manager yang dapat membuat Master SKU.");
    const masterSku = input.masterSku.trim().toUpperCase();
    try {
      return await this.prisma.client.$transaction(async (tx) => {
        const product = await tx.product.create({ data: { tenantId: auth.tenantId, masterSku, name: input.name.trim(), variant: input.variant?.trim() || null } });
        const pool = await tx.stockPool.findFirst({ where: { tenantId: auth.tenantId, isDefault: true }, select: { id: true } });
        if (pool) await tx.stockBalance.create({ data: { tenantId: auth.tenantId, poolId: pool.id, productId: product.id, onHand: 0, reserved: 0, buffer: 0 } });
        await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "product.created", resource: "product", resourceId: product.id, after: { masterSku, name: product.name } } });
        return product;
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") throw new ConflictException("Master SKU tersebut sudah digunakan di workspace ini.");
      throw error;
    }
  }

  async update(auth: AuthContext, productId: string, input: UpdateProductDto) {
    if (!canManage(auth.role)) throw new ForbiddenException("Hanya owner, admin, atau manager yang dapat mengubah produk.");
    const current = await this.prisma.client.product.findFirst({ where: { id: productId, tenantId: auth.tenantId } });
    if (!current) throw new NotFoundException("Produk tidak ditemukan.");
    const updated = await this.prisma.client.product.update({
      where: { tenantId_id: { tenantId: auth.tenantId, id: current.id } },
      data: { ...(input.name !== undefined ? { name: input.name.trim() } : {}), ...(input.variant !== undefined ? { variant: input.variant.trim() || null } : {}) },
    });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "product.updated", resource: "product", resourceId: current.id, before: { name: current.name, variant: current.variant }, after: { name: updated.name, variant: updated.variant } } });
    return updated;
  }

  async mapListing(auth: AuthContext, listingId: string, input: MapListingDto) {
    if (!canManage(auth.role)) throw new ForbiddenException("Hanya owner, admin, atau manager yang dapat memetakan listing.");
    const listing = await this.prisma.client.listing.findFirst({ where: { id: listingId, tenantId: auth.tenantId } });
    if (!listing) throw new NotFoundException("Listing tidak ditemukan.");
    if (input.productId) {
      const product = await this.prisma.client.product.findFirst({ where: { id: input.productId, tenantId: auth.tenantId }, select: { id: true } });
      if (!product) throw new NotFoundException("Master SKU tidak ditemukan di workspace ini.");
    }
    const mapped = await this.prisma.client.listing.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: listingId } }, data: { productId: input.productId ?? null, mappedAt: input.productId ? new Date() : null } });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "listing.mapping_changed", resource: "listing", resourceId: listingId, before: { productId: listing.productId }, after: { productId: mapped.productId } } });
    return mapped;
  }
}
