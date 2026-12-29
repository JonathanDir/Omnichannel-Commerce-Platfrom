import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { PrismaService } from "./prisma.service";

@Injectable()
export class OutboxWorker implements OnModuleInit, OnModuleDestroy {
  private redis?: IORedis;
  private queue?: Queue;
  private worker?: Worker;
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    if (!process.env.REDIS_URL) return;
    this.redis = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
    this.queue = new Queue("ipteknesia-outbox", { connection: this.redis });
    this.worker = new Worker("ipteknesia-outbox", async (job) => {
      const eventId = String(job.data.eventId);
      const event = await this.prisma.client.outboxEvent.findUnique({ where: { id: eventId } });
      if (!event || event.state === "COMPLETED") return;
      await this.prisma.client.outboxEvent.update({ where: { id: eventId }, data: { state: "COMPLETED", processedAt: new Date(), attempts: { increment: 1 } } });
    }, { connection: this.redis });
    await this.enqueuePending().catch(() => undefined);
    this.timer = setInterval(() => void this.enqueuePending().catch(() => undefined), 5000);
  }

  async onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    await this.worker?.close();
    await this.queue?.close();
    await this.redis?.quit();
  }

  private async enqueuePending() {
    if (!this.queue) return;
    const events = await this.prisma.client.outboxEvent.findMany({
      where: { state: { in: ["PENDING", "RETRY"] }, availableAt: { lte: new Date() } },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    for (const event of events) {
      await this.prisma.client.outboxEvent.update({ where: { id: event.id }, data: { state: "PROCESSING", attempts: { increment: 1 } } });
      try {
        await this.queue.add(event.eventType, { eventId: event.id, tenantId: event.tenantId, idempotencyKey: event.idempotencyKey }, { jobId: event.id, removeOnComplete: true, removeOnFail: false, attempts: 5, backoff: { type: "exponential", delay: 2000 } });
      } catch {
        await this.prisma.client.outboxEvent.update({ where: { id: event.id }, data: { state: "RETRY", availableAt: new Date(Date.now() + 5000) } });
      }
    }
  }
}
