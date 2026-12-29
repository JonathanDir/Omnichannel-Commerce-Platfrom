import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";
import type { AssigneeDto, ConversationStatusDto, ReplyDto } from "./reply.dto";
import type { InternalNoteDto, ReplyTemplateDto } from "./inbox.dto";

@Injectable()
export class InboxService {
  constructor(private readonly prisma: PrismaService) {}

  async list(auth: AuthContext) {
    this.assertInboxAccess(auth);
    const conversations = await this.prisma.client.conversation.findMany({
      where: { tenantId: auth.tenantId, ...(auth.role === "agent" ? { assigneeId: auth.userId } : {}) },
      orderBy: { updatedAt: "desc" },
      include: {
        store: { select: { channel: true, displayName: true, state: true } },
        assignee: { select: { id: true, name: true } },
        messages: { orderBy: { createdAt: "asc" }, take: 100, include: { conversation: { select: { id: true } } } },
        internalNotes: { orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, name: true } } } },
      },
      take: 100,
    });
    return { mode: "MOCK_ONLY", data: conversations };
  }

  async listAgents(auth: AuthContext) {
    if (!["owner", "admin", "manager", "cs_supervisor"].includes(auth.role)) throw new ForbiddenException("Hanya supervisor atau administrator yang dapat melihat daftar agen.");
    const data = await this.prisma.client.user.findMany({
      where: { tenantId: auth.tenantId, active: true, role: { in: ["AGENT", "CS_SUPERVISOR"] } },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: "asc" },
    });
    return { data };
  }

  async templates(auth: AuthContext) {
    this.assertInboxAccess(auth);
    const data = await this.prisma.client.replyTemplate.findMany({ where: { tenantId: auth.tenantId }, orderBy: { name: "asc" } });
    return { data, source: "WORKSPACE_DATA" };
  }

  async createTemplate(auth: AuthContext, input: ReplyTemplateDto) {
    if (!["owner", "admin", "manager", "cs_supervisor"].includes(auth.role)) throw new ForbiddenException("Hanya supervisor atau administrator yang dapat membuat template balasan.");
    const existing = await this.prisma.client.replyTemplate.findFirst({ where: { tenantId: auth.tenantId, name: { equals: input.name.trim(), mode: "insensitive" } } });
    if (existing) throw new ConflictException("Nama template tersebut sudah digunakan.");
    const data = await this.prisma.client.replyTemplate.create({ data: { tenantId: auth.tenantId, createdById: auth.userId, name: input.name.trim(), content: input.content.trim() } });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inbox.template_created", resource: "reply_template", resourceId: data.id, after: { name: data.name } } });
    return { data, source: "WORKSPACE_DATA" };
  }

  async reply(auth: AuthContext, conversationId: string, input: ReplyDto) {
    if (!["owner", "admin", "manager", "agent", "cs_supervisor"].includes(auth.role)) throw new ForbiddenException("Peran pengguna ini tidak dapat membalas percakapan.");
    const body = input.body.trim();
    if (!body) throw new BadRequestException("Isi pesan tidak boleh kosong.");

    const conversation = await this.prisma.client.conversation.findFirst({
      where: { id: conversationId, tenantId: auth.tenantId },
      select: { id: true, status: true, assigneeId: true },
    });
    if (!conversation) throw new NotFoundException("Percakapan tidak ditemukan.");
    this.assertAgentAssignment(auth, conversation.assigneeId);

    return this.prisma.client.$transaction(async (tx) => {
      const prior = await tx.message.findFirst({ where: { tenantId: auth.tenantId, idempotencyKey: input.idempotencyKey } });
      if (prior) {
        if (prior.conversationId !== conversation.id || prior.body !== body) {
          throw new ConflictException("Kunci idempotensi ini sudah digunakan untuk balasan yang berbeda.");
        }
        return { mode: "MOCK_ONLY", deliveryState: "LOCAL_ONLY", duplicate: true, message: prior };
      }

      const message = await tx.message.create({
        data: {
          tenantId: auth.tenantId,
          conversationId: conversation.id,
          direction: "OUTBOUND",
          body,
          deliveryState: "LOCAL_ONLY",
          idempotencyKey: input.idempotencyKey,
        },
      });
      await tx.conversation.update({
        where: { tenantId_id: { tenantId: auth.tenantId, id: conversation.id } },
        data: { preview: body, unreadCount: 0, status: "PENDING" },
      });
      await tx.auditEvent.create({
        data: {
          tenantId: auth.tenantId,
          actorId: auth.userId,
          action: "inbox.reply_previewed",
          resource: "conversation",
          resourceId: conversation.id,
          after: { messageId: message.id, deliveryState: "LOCAL_ONLY" },
        },
      });
      return { mode: "MOCK_ONLY", deliveryState: "LOCAL_ONLY", duplicate: false, message };
    });
  }

  async setStatus(auth: AuthContext, conversationId: string, input: ConversationStatusDto) {
    this.assertInboxAccess(auth);
    const existing = await this.prisma.client.conversation.findFirst({ where: { id: conversationId, tenantId: auth.tenantId }, select: { status: true, assigneeId: true } });
    if (!existing) throw new NotFoundException("Percakapan tidak ditemukan.");
    this.assertAgentAssignment(auth, existing.assigneeId);
    const updated = await this.prisma.client.conversation.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: conversationId } }, data: { status: input.status } });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inbox.status_changed", resource: "conversation", resourceId: conversationId, before: { status: existing.status }, after: { status: updated.status } } });
    return { data: updated, source: "WORKSPACE_DATA" };
  }

  async assign(auth: AuthContext, conversationId: string, input: AssigneeDto) {
    if (!["owner", "admin", "manager", "cs_supervisor"].includes(auth.role)) throw new ForbiddenException("Hanya supervisor atau administrator yang dapat menugaskan percakapan.");
    const existing = await this.prisma.client.conversation.findFirst({ where: { id: conversationId, tenantId: auth.tenantId }, select: { assigneeId: true } });
    if (!existing) throw new NotFoundException("Percakapan tidak ditemukan.");
    const assigneeId = input.userId ?? null;
    if (assigneeId) {
      const user = await this.prisma.client.user.findFirst({ where: { id: assigneeId, tenantId: auth.tenantId, active: true }, select: { id: true } });
      if (!user) throw new NotFoundException("Agen aktif tidak ditemukan di workspace ini.");
    }
    const updated = await this.prisma.client.conversation.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: conversationId } }, data: { assigneeId } });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inbox.assignee_changed", resource: "conversation", resourceId: conversationId, before: { assigneeId: existing.assigneeId }, after: { assigneeId: updated.assigneeId } } });
    return { data: updated, source: "WORKSPACE_DATA" };
  }

  async addNote(auth: AuthContext, conversationId: string, input: InternalNoteDto) {
    this.assertInboxAccess(auth);
    const conversation = await this.prisma.client.conversation.findFirst({ where: { id: conversationId, tenantId: auth.tenantId }, select: { id: true, assigneeId: true } });
    if (!conversation) throw new NotFoundException("Percakapan tidak ditemukan.");
    this.assertAgentAssignment(auth, conversation.assigneeId);
    const data = await this.prisma.client.internalNote.create({ data: { tenantId: auth.tenantId, userId: auth.userId, conversationId: conversation.id, content: input.content.trim() } });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inbox.internal_note_added", resource: "conversation", resourceId: conversation.id, after: { noteId: data.id } } });
    return { data, source: "WORKSPACE_DATA" };
  }

  async markRead(auth: AuthContext, conversationId: string) {
    this.assertInboxAccess(auth);
    const conversation = await this.prisma.client.conversation.findFirst({ where: { id: conversationId, tenantId: auth.tenantId }, select: { id: true, assigneeId: true } });
    if (!conversation) throw new NotFoundException("Percakapan tidak ditemukan.");
    this.assertAgentAssignment(auth, conversation.assigneeId);
    const data = await this.prisma.client.conversation.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: conversation.id } }, data: { unreadCount: 0 } });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "inbox.marked_read", resource: "conversation", resourceId: conversation.id } });
    return { data, source: "WORKSPACE_DATA" };
  }

  private assertInboxAccess(auth: AuthContext) {
    if (!["owner", "admin", "manager", "agent", "cs_supervisor"].includes(auth.role)) throw new ForbiddenException("Peran pengguna ini tidak memiliki akses ke percakapan pelanggan.");
  }

  private assertAgentAssignment(auth: AuthContext, assigneeId: string | null) {
    if (auth.role === "agent" && assigneeId !== auth.userId) throw new ForbiddenException("Agen hanya dapat mengakses percakapan yang ditugaskan kepadanya.");
  }
}
