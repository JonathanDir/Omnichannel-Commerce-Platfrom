import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";
import type { MockInboundDto } from "./mock-inbound.dto";

@Injectable()
export class MockProviderService {
  constructor(private readonly prisma: PrismaService) {}

  async receiveInbound(auth: AuthContext, input: MockInboundDto) {
    if (!["owner", "admin", "manager", "agent", "cs_supervisor"].includes(auth.role)) throw new ForbiddenException("Peran pengguna ini tidak diizinkan menjalankan simulasi inbox.");
    if (process.env.NODE_ENV === "production" || process.env.PROVIDER_MODE !== "mock") {
      throw new ForbiddenException("Simulasi provider hanya tersedia pada mode mock non-production.");
    }
    const body = input.body.trim();
    const store = await this.prisma.client.store.findFirst({ where: { id: input.storeId, tenantId: auth.tenantId, state: "MOCK_ONLY" }, select: { id: true, channel: true } });
    if (!store) throw new NotFoundException("Toko mock tidak ditemukan dalam workspace ini.");
    const idempotencyKey = `mock-inbound:${store.id}:${input.externalMessageId}`;
    return this.prisma.client.$transaction(async (tx) => {
      const prior = await tx.message.findFirst({ where: { tenantId: auth.tenantId, idempotencyKey } });
      if (prior) return { mode: "MOCK_ONLY", duplicate: true, deliveryState: prior.deliveryState, conversationId: prior.conversationId, messageId: prior.id };

      const conversation = await tx.conversation.upsert({
        where: { tenantId_storeId_externalId: { tenantId: auth.tenantId, storeId: store.id, externalId: input.externalConversationId } },
        update: { customer: input.customer.trim(), preview: body, unreadCount: { increment: 1 }, status: "OPEN" },
        create: { tenantId: auth.tenantId, storeId: store.id, externalId: input.externalConversationId, customer: input.customer.trim(), preview: body, unreadCount: 1, status: "OPEN" },
      });
      const message = await tx.message.create({ data: { tenantId: auth.tenantId, conversationId: conversation.id, direction: "INBOUND", body, deliveryState: "RECEIVED", externalId: input.externalMessageId, idempotencyKey } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "mock.inbound_received", resource: "conversation", resourceId: conversation.id, after: { channel: store.channel, messageId: message.id, source: "mock" } } });
      return { mode: "MOCK_ONLY", duplicate: false, deliveryState: "RECEIVED", conversationId: conversation.id, messageId: message.id };
    });
  }
}
