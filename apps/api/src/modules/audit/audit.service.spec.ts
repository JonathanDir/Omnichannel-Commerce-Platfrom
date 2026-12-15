import { ForbiddenException } from "@nestjs/common";
import { AuditService } from "./audit.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("AuditService.list", () => {
  const auth: AuthContext = { tenantId: "tenant-a", userId: "owner-a", role: "owner" };
  const findMany = jest.fn();
  const service = new AuditService({ client: { auditEvent: { findMany } } } as unknown as PrismaService);
  beforeEach(() => { jest.clearAllMocks(); findMany.mockResolvedValue([]); });

  it("returns only the active tenant's events with actor details", async () => {
    await service.list(auth, undefined, 25);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { tenantId: "tenant-a" }, take: 25,
      select: expect.objectContaining({ actor: { select: { id: true, name: true, email: true } } }),
    }));
  });

  it("uses a bounded cursor page", async () => {
    await service.list(auth, "event-1", 500);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ cursor: { id: "event-1" }, skip: 1, take: 100 }));
  });

  it("denies access to operational roles without audit permissions", async () => {
    await expect(service.list({ ...auth, role: "agent" })).rejects.toBeInstanceOf(ForbiddenException);
  });
});
