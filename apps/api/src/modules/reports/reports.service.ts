import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import type { AuthContext } from "../auth/session.guard";

const csvCell = (value: string | number | Date) => {
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async exportOrders(auth: AuthContext, from?: string, to?: string) {
    if (!["owner", "admin", "manager", "analyst", "viewer"].includes(auth.role)) throw new ForbiddenException("Peran pengguna ini tidak memiliki izin ekspor laporan.");
    const start = from ? new Date(from) : undefined;
    const end = to ? new Date(to) : undefined;
    if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) throw new BadRequestException("Tanggal laporan tidak valid.");
    if (start && end && start > end) throw new BadRequestException("Tanggal mulai tidak boleh melewati tanggal akhir.");
    const orders = await this.prisma.client.order.findMany({
      where: { tenantId: auth.tenantId, ...(start || end ? { placedAt: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } } : {}) },
      include: { store: { select: { channel: true, displayName: true } } },
      orderBy: { placedAt: "desc" }, take: 10000,
    });
    const lines = ["order_id,channel,store,customer,status,total,item_count,placed_at"];
    for (const order of orders) {
      lines.push([
        order.externalId,
        order.store.channel,
        order.store.displayName,
        ["owner", "admin", "manager"].includes(auth.role) ? order.customer : "Disamarkan",
        order.status,
        order.total.toString(),
        order.itemCount,
        order.placedAt,
      ].map(csvCell).join(","));
    }
    return { csv: `\uFEFF${lines.join("\r\n")}`, count: orders.length };
  }
}
