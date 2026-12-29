import { BadRequestException } from "@nestjs/common";
import { OrdersService } from "./orders.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("OrdersService", () => {
  const auth: AuthContext = { tenantId: "tenant-a", userId: "user-a", role: "owner" };
  const database: Record<string, any> = {
    order: { findMany: jest.fn().mockResolvedValue([]), aggregate: jest.fn().mockResolvedValue({ _sum: { total: 1000, itemCount: 2 }, _count: { _all: 1 } }), count: jest.fn().mockResolvedValue(1), groupBy: jest.fn().mockResolvedValue([]) },
    conversation: { count: jest.fn().mockResolvedValue(2) },
  };
  const service = new OrdersService({ client: database } as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  it("lists tenant scoped orders with requested channel/status filters", async () => {
    await service.list(auth, "processing", "shopee");
    expect(database.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "tenant-a", status: "PROCESSING", store: { channel: "SHOPEE" } } }));
  });

  it("rejects unknown status filters", async () => {
    await expect(service.list(auth, "awaiting_payment")).rejects.toBeInstanceOf(BadRequestException);
    expect(database.order.findMany).not.toHaveBeenCalled();
  });

  it("derives dashboard values from tenant database aggregates", async () => {
    await expect(service.summary(auth)).resolves.toMatchObject({ source: "WORKSPACE_DATA", gmv: 1000, orderCount: 1, averageOrderValue: 1000, openConversations: 2 });
    expect(database.order.aggregate).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "tenant-a", status: { in: ["PAID", "PROCESSING", "SHIPPED"] } } }));
  });
});
