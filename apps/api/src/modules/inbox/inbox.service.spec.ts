import { ConflictException, ForbiddenException } from "@nestjs/common";
import { InboxService } from "./inbox.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("InboxService", () => {
  const auth: AuthContext = { tenantId: "tenant-a", userId: "agent-a", role: "agent" };
  let tx: Record<string, any>;
  let database: Record<string, any>;
  let service: InboxService;

  beforeEach(() => {
    tx = {
      message: { findFirst: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ id: "message-a", body: "Halo", deliveryState: "LOCAL_ONLY" }) },
      conversation: { update: jest.fn() },
      auditEvent: { create: jest.fn() },
    };
    database = {
      conversation: { findMany: jest.fn().mockResolvedValue([]), findFirst: jest.fn().mockResolvedValue({ id: "conversation-a", status: "OPEN", assigneeId: "agent-a" }) },
      $transaction: jest.fn((callback: (value: typeof tx) => unknown) => callback(tx)),
    };
    service = new InboxService({ client: database } as unknown as PrismaService);
  });

  it("lists only conversations in the authenticated tenant and labels the result mock-only", async () => {
    await expect(service.list(auth)).resolves.toEqual({ mode: "MOCK_ONLY", data: [] });
    expect(database.conversation.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "tenant-a", assigneeId: "agent-a" } }));
  });

  it("stores replies locally and never reports marketplace delivery", async () => {
    const result = await service.reply(auth, "conversation-a", { body: " Halo ", idempotencyKey: "reply-key-0001" });
    expect(result).toMatchObject({ mode: "MOCK_ONLY", deliveryState: "LOCAL_ONLY", duplicate: false });
    expect(tx.message.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ direction: "OUTBOUND", body: "Halo", deliveryState: "LOCAL_ONLY", idempotencyKey: "reply-key-0001" }) }));
    expect(tx.conversation.update).toHaveBeenCalled();
    expect(tx.auditEvent.create).toHaveBeenCalled();
  });

  it("returns the existing local reply for an identical idempotent retry", async () => {
    tx.message.findFirst.mockResolvedValue({ id: "message-old", conversationId: "conversation-a", body: "Halo", deliveryState: "LOCAL_ONLY" });
    await expect(service.reply(auth, "conversation-a", { body: "Halo", idempotencyKey: "reply-key-0002" })).resolves.toMatchObject({ duplicate: true, deliveryState: "LOCAL_ONLY" });
    expect(tx.message.create).not.toHaveBeenCalled();
  });

  it("rejects a reused key for a different reply", async () => {
    tx.message.findFirst.mockResolvedValue({ id: "message-old", conversationId: "conversation-a", body: "Sebelumnya", deliveryState: "LOCAL_ONLY" });
    await expect(service.reply(auth, "conversation-a", { body: "Halo", idempotencyKey: "reply-key-0003" })).rejects.toBeInstanceOf(ConflictException);
  });

  it("denies reply access to analyst role", async () => {
    await expect(service.reply({ ...auth, role: "analyst" }, "conversation-a", { body: "Halo", idempotencyKey: "reply-key-0004" })).rejects.toBeInstanceOf(ForbiddenException);
    expect(database.$transaction).not.toHaveBeenCalled();
  });
});
