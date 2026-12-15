import { Body, Controller, Get, Headers, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/session.guard";
import { SessionGuard } from "../auth/session.guard";
import { AdjustStockDto, SetBufferDto } from "./adjust-stock.dto";
import { InventoryService } from "./inventory.service";
import { CreateReservationDto, FinalizeReservationDto } from "./reservation.dto";
import { ReservationService } from "./reservation.service";

@Controller("inventory")
@UseGuards(SessionGuard)
export class InventoryController {
  constructor(private readonly inventory: InventoryService, private readonly reservations: ReservationService) {}

  @Get("products")
  listProducts(@Req() request: AuthenticatedRequest, @Query("poolId") poolId?: string) {
    return this.inventory.listProducts(request.auth, poolId);
  }

  @Get("reservations")
  listReservations(@Req() request: AuthenticatedRequest, @Query("state") state?: string) { return this.reservations.list(request.auth, state); }

  @Get("movements")
  listMovements(@Req() request: AuthenticatedRequest, @Query("productId") productId?: string, @Query("poolId") poolId?: string) { return this.inventory.listMovements(request.auth, productId, poolId); }

  @Post("products/:productId/adjustments")
  adjust(@Req() request: AuthenticatedRequest, @Param("productId") productId: string, @Headers("idempotency-key") idempotencyKey: string | undefined, @Body() body: AdjustStockDto) {
    return this.inventory.adjust(request.auth, productId, idempotencyKey, body);
  }

  @Patch("products/:productId/buffer")
  setBuffer(@Req() request: AuthenticatedRequest, @Param("productId") productId: string, @Body() body: SetBufferDto) {
    return this.inventory.setBuffer(request.auth, productId, body);
  }

  @Post("products/:productId/reservations")
  reserve(@Req() request: AuthenticatedRequest, @Param("productId") productId: string, @Body() body: CreateReservationDto) {
    return this.reservations.reserve(request.auth, productId, body);
  }

  @Post("reservations/:reservationId/release")
  release(@Req() request: AuthenticatedRequest, @Param("reservationId") reservationId: string, @Body() body: FinalizeReservationDto) {
    return this.reservations.finalize(request.auth, reservationId, body, "release");
  }

  @Post("reservations/:reservationId/fulfill")
  fulfill(@Req() request: AuthenticatedRequest, @Param("reservationId") reservationId: string, @Body() body: FinalizeReservationDto) {
    return this.reservations.finalize(request.auth, reservationId, body, "fulfill");
  }
}
