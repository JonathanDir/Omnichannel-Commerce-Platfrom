import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/session.guard";
import { SessionGuard } from "../auth/session.guard";
import { CreateProductDto, MapListingDto, UpdateProductDto } from "./product.dto";
import { ProductsService } from "./products.service";

@Controller("products")
@UseGuards(SessionGuard)
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest, @Query("search") search?: string) { return this.products.list(request.auth, search); }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateProductDto) { return this.products.create(request.auth, body); }

  @Patch(":productId")
  update(@Req() request: AuthenticatedRequest, @Param("productId") id: string, @Body() body: UpdateProductDto) { return this.products.update(request.auth, id, body); }

  @Patch("listings/:listingId/mapping")
  mapListing(@Req() request: AuthenticatedRequest, @Param("listingId") id: string, @Body() body: MapListingDto) { return this.products.mapListing(request.auth, id, body); }
}
