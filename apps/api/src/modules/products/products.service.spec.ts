import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { ProductsService } from "./products.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("ProductsService", () => {
  const auth: AuthContext = { tenantId: "tenant-a", userId: "owner-a", role: "owner" };
  let tx: Record<string, any>;
  let database: Record<string, any>;
  let service: ProductsService;

  beforeEach(() => {
    tx = {
      product: { create: jest.fn().mockResolvedValue({ id: "product-a", masterSku: "SKU-1", name: "Produk", variant: null }) },
      stockPool: { findFirst: jest.fn().mockResolvedValue({ id: "pool-a" }) },
      stockBalance: { create: jest.fn() },
      auditEvent: { create: jest.fn() },
    };
    database = {
      product: { findMany: jest.fn().mockResolvedValue([]), findFirst: jest.fn(), update: jest.fn() },
      listing: { findFirst: jest.fn(), update: jest.fn() },
      $transaction: jest.fn((callback: (value: typeof tx) => unknown) => callback(tx)),
    };
    service = new ProductsService({ client: database } as unknown as PrismaService);
  });

  it("lists product data scoped to the authenticated tenant", async () => {
    await service.list(auth, "SKU");
    expect(database.product.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ tenantId: "tenant-a" }) }));
  });

  it("creates a Master SKU with an empty default balance and audit record", async () => {
    await service.create(auth, { masterSku: " sku-1 ", name: " Produk " });
    expect(tx.product.create).toHaveBeenCalledWith({ data: { tenantId: "tenant-a", masterSku: "SKU-1", name: "Produk", variant: null } });
    expect(tx.stockBalance.create).toHaveBeenCalled();
    expect(tx.auditEvent.create).toHaveBeenCalled();
  });

  it("denies product creation to roles without catalog permission", async () => {
    await expect(service.create({ ...auth, role: "agent" }, { masterSku: "SKU-1", name: "Produk" })).rejects.toBeInstanceOf(ForbiddenException);
    expect(database.$transaction).not.toHaveBeenCalled();
  });

  it("does not map a listing to a product from another workspace", async () => {
    database.listing.findFirst.mockResolvedValue({ id: "listing-a", productId: null });
    database.product.findFirst.mockResolvedValue(null);
    await expect(service.mapListing(auth, "listing-a", { productId: "foreign-product-id-0001" })).rejects.toBeInstanceOf(NotFoundException);
    expect(database.listing.update).not.toHaveBeenCalled();
  });
});
