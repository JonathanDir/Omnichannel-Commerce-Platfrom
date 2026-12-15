import { ForbiddenException } from "@nestjs/common";
import { UsersService } from "./users.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("UsersService.setActive", () => {
  const owner: AuthContext = { tenantId: "tenant-a", userId: "owner-a", role: "owner" };
  const database: Record<string, any> = {
    user: { findFirst: jest.fn(), count: jest.fn(), update: jest.fn().mockResolvedValue({ id: "user-b", active: false, email: "b@example.com", name: "B", role: "AGENT" }) },
    auditEvent: { create: jest.fn() },
  };
  const service = new UsersService({ client: database } as unknown as PrismaService);
  beforeEach(() => jest.clearAllMocks());

  it("prevents an account from deactivating its own active session", async () => {
    await expect(service.setActive(owner, owner.userId, { active: false })).rejects.toBeInstanceOf(ForbiddenException);
    expect(database.user.findFirst).not.toHaveBeenCalled();
  });

  it("keeps at least one owner active", async () => {
    database.user.findFirst.mockResolvedValue({ id: "owner-b", role: "OWNER", active: true });
    database.user.count.mockResolvedValue(1);
    await expect(service.setActive(owner, "owner-b", { active: false })).rejects.toThrow("setidaknya satu owner aktif");
    expect(database.user.update).not.toHaveBeenCalled();
  });

  it("denies membership management to regular agents", async () => {
    await expect(service.list({ ...owner, role: "agent" })).rejects.toBeInstanceOf(ForbiddenException);
  });
});
