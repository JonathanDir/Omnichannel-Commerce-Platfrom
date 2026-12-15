import { Controller, Get, Query, Req, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import type { AuthenticatedRequest } from "../auth/session.guard";
import { SessionGuard } from "../auth/session.guard";
import { ReportsService } from "./reports.service";

@Controller("reports")
@UseGuards(SessionGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get("orders.csv")
  async exportOrders(@Req() request: AuthenticatedRequest, @Query("from") from: string | undefined, @Query("to") to: string | undefined, @Res() response: Response) {
    const result = await this.reports.exportOrders(request.auth, from, to);
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", 'attachment; filename="ipteknesia-orders.csv"');
    response.setHeader("X-Export-Row-Count", String(result.count));
    response.send(result.csv);
  }
}
