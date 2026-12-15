import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/session.guard";
import { SessionGuard } from "../auth/session.guard";
import { OrdersService } from "./orders.service";
import { UpdateOrderStatusDto } from "./update-order.dto";

@Controller()
@UseGuards(SessionGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get("orders")
  list(@Req() request: AuthenticatedRequest, @Query("status") status?: string, @Query("channel") channel?: string, @Query("from") from?: string, @Query("to") to?: string, @Query("customer") customer?: string) {
    return this.orders.list(request.auth, status, channel, from, to, customer);
  }

  @Get("orders/:orderId")
  detail(@Req() request: AuthenticatedRequest, @Param("orderId") orderId: string) {
    return this.orders.detail(request.auth, orderId);
  }

  @Patch("orders/:orderId/status")
  updateStatus(@Req() request: AuthenticatedRequest, @Param("orderId") orderId: string, @Body() body: UpdateOrderStatusDto) {
    return this.orders.updateStatus(request.auth, orderId, body);
  }

  @Get("dashboard/summary")
  summary(@Req() request: AuthenticatedRequest, @Query("from") from?: string, @Query("to") to?: string, @Query("channel") channel?: string) {
    return this.orders.summary(request.auth, from, to, channel);
  }
}
