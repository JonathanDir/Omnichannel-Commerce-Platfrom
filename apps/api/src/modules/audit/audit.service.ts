import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async list(auth: AuthContext, cursor?: string, limit = 50) {
    if (!["owner", "admin", "manager", "analyst", "viewer"].includes(auth.role)) {
      throw new ForbiddenException("Peran pengguna ini tidak memiliki akses ke catatan aktivitas.");
    }
    const take = Math.min(Math.max(Number.isFinite(limit) ? Math.floor(limit) : 50, 1), 100);
    const events = await this.prisma.client.auditEvent.findMany({
      where: { tenantId: auth.tenantId },
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take,
      select: {
        id: true, action: true, resource: true, resourceId: true, reason: true,
        before: true, after: true, createdAt: true,
        actor: { select: { id: true, name: true, email: true } },
      },
    });
    return { data: events, nextCursor: events.length === take ? events.at(-1)?.id ?? null : null };
  }
}
