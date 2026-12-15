import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { ReportsService } from "./reports.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("ReportsService.exportOrders", () => {
  const owner: AuthContext = { tenantId: "tenant-a", userId: "owner-a", role: "owner" };
  const database: Record<string, any> = { order: { findMany: jest.fn().mockResolvedValue([{ externalId: "ORDER-1", customer: "=1+1", status: "PAID", total: { toString: () => "1000.00" }, itemCount: 1, placedAt: new Date("2026-12-11T00:00:00Z"), store: { channel: "SHOPEE", displayName: "Toko Demo" } }]) } };
  const service = new ReportsService({ client: database } as unknown as PrismaService);
  beforeEach(() => jest.clearAllMocks());

  it("exports tenant-scoped CSV and prefixes formula-like customer values", async () => {
    const result = await service.exportOrders(owner);
    expect(database.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "tenant-a" } }));
    expect(result.csv).toContain("'=1+1");
    expect(result.csv).toContain('"ORDER-1"');
    expect(result.count).toBe(1);
  });

  it("filters dates and rejects an inverted date range", async () => {
    await service.exportOrders(owner, "2026-12-01", "2026-12-11");
    expect(database.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ tenantId: "tenant-a", placedAt: expect.objectContaining({ gte: expect.any(Date), lte: expect.any(Date) }) }) }));
    await expect(service.exportOrders(owner, "2026-12-12", "2026-12-11")).rejects.toBeInstanceOf(BadRequestException);
  });

  it("denies export to roles without report access", async () => {
    await expect(service.exportOrders({ ...owner, role: "agent" })).rejects.toBeInstanceOf(ForbiddenException);
  });
});
