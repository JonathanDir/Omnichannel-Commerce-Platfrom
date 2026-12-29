import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { createDatabaseClient } from "@ipteknesia/database/client";
import type { DatabaseClient } from "@ipteknesia/database/client";

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client: DatabaseClient;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL must be set before starting the API.");
    this.client = createDatabaseClient(connectionString);
  }

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }

  get user() { return this.client.user; }
  get session() { return this.client.session; }
  get tenant() { return this.client.tenant; }
  get passwordResetToken() { return this.client.passwordResetToken; }
}
