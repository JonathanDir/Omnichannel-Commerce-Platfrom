import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { MockProviderService } from "./mock-provider.service";
import type { AuthContext } from "../auth/session.guard";
import type { PrismaService } from "../database/prisma.service";

describe("MockProviderService", () => {
  const auth: AuthContext = { tenantId: "tenant-a", userId: "owner-a", role: "owner" };
  let tx: Record<string, any>;
  let database: Record<string, any>;
  let service: MockProviderService;
  const previousMode = process.env.PROVIDER_MODE;
  const previousNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.PROVIDER_MODE = "mock";
    process.env.NODE_ENV = "test";
    tx = {
      message: { findFirst: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ id: "message-a" }) },
      conversation: { upsert: jest.fn().mockResolvedValue({ id: "conversation-a" }) },
      auditEvent: { create: jest.fn() },
    };
    database = { store: { findFirst: jest.fn().mockResolvedValue({ id: "store-a", channel: "SHOPEE" }) }, $transaction: jest.fn((callback: (value: typeof tx) => unknown) => callback(tx)) };
    service = new MockProviderService({ client: database } as unknown as PrismaService);
  });

  afterAll(() => {
    if (previousMode === undefined) delete process.env.PROVIDER_MODE; else process.env.PROVIDER_MODE = previousMode;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previousNodeEnv;
  });

  const event = { storeId: "store-a", externalConversationId: "chat-1", externalMessageId: "msg-1", customer: "Pelanggan", body: "Halo" };

  it("persists an inbound event as received in mock mode", async () => {
    await expect(service.receiveInbound(auth, event)).resolves.toMatchObject({ mode: "MOCK_ONLY", duplicate: false, deliveryState: "RECEIVED" });
    expect(tx.message.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ direction: "INBOUND", deliveryState: "RECEIVED", body: "Halo" }) }));
    expect(tx.auditEvent.create).toHaveBeenCalled();
  });

  it("replays the same provider message without incrementing unread twice", async () => {
    tx.message.findFirst.mockResolvedValue({ id: "prior", conversationId: "conversation-a", deliveryState: "RECEIVED" });
    await expect(service.receiveInbound(auth, event)).resolves.toMatchObject({ duplicate: true, messageId: "prior" });
    expect(tx.conversation.upsert).not.toHaveBeenCalled();
    expect(tx.message.create).not.toHaveBeenCalled();
  });

  it("rejects stores outside the tenant or not marked mock-only", async () => {
    database.store.findFirst.mockResolvedValue(null);
    await expect(service.receiveInbound(auth, event)).rejects.toBeInstanceOf(NotFoundException);
    expect(database.store.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "store-a", tenantId: "tenant-a", state: "MOCK_ONLY" } }));
  });

  it("cannot be used in production or non-mock mode", async () => {
    process.env.NODE_ENV = "production";
    await expect(service.receiveInbound(auth, event)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
