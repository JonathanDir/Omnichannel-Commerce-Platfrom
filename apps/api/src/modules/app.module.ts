import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { CapabilitiesController } from "./integrations/capabilities.controller";
import { CapabilityService } from "./integrations/capability.service";
import { PrismaService } from "./database/prisma.service";
import { AuthController } from "./auth/auth.controller";
import { AuthService } from "./auth/auth.service";
import { SessionGuard } from "./auth/session.guard";
import { InventoryController } from "./inventory/inventory.controller";
import { InventoryService } from "./inventory/inventory.service";
import { InboxController } from "./inbox/inbox.controller";
import { InboxService } from "./inbox/inbox.service";
import { ProductsController } from "./products/products.controller";
import { ProductsService } from "./products/products.service";
import { OrdersController } from "./orders/orders.controller";
import { OrdersService } from "./orders/orders.service";
import { UsersController } from "./users/users.controller";
import { UsersService } from "./users/users.service";
import { MockProviderController } from "./integrations/mock-provider.controller";
import { MockProviderService } from "./integrations/mock-provider.service";
import { ReservationService } from "./inventory/reservation.service";
import { ReportsController } from "./reports/reports.controller";
import { ReportsService } from "./reports/reports.service";
import { AuditController } from "./audit/audit.controller";
import { AuditService } from "./audit/audit.service";
import { OutboxWorker } from "./database/outbox.worker";

@Module({
  controllers: [HealthController, CapabilitiesController, AuthController, InventoryController, InboxController, ProductsController, OrdersController, UsersController, MockProviderController, ReportsController, AuditController],
  providers: [CapabilityService, AuthService, PrismaService, SessionGuard, InventoryService, ReservationService, InboxService, ProductsService, OrdersService, UsersService, MockProviderService, ReportsService, AuditService, OutboxWorker],
})
export class AppModule {}
