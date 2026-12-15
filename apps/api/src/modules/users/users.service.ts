import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { hashPassword } from "../auth/auth.service";
import type { AuthContext } from "../auth/session.guard";
import { PrismaService } from "../database/prisma.service";
import type { CreateUserDto, SetUserActiveDto } from "./user.dto";

const adminRoles = ["owner", "admin"];

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(auth: AuthContext) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat melihat daftar anggota.");
    const data = await this.prisma.client.user.findMany({ where: { tenantId: auth.tenantId }, select: { id: true, email: true, name: true, role: true, active: true, createdAt: true }, orderBy: { createdAt: "asc" } });
    return { data };
  }

  async create(auth: AuthContext, input: CreateUserDto) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat menambah anggota.");
    try {
      const user = await this.prisma.client.user.create({ data: { tenantId: auth.tenantId, email: input.email.trim().toLowerCase(), name: input.name.trim(), passwordHash: hashPassword(input.password), role: input.role }, select: { id: true, email: true, name: true, role: true, active: true, createdAt: true } });
      await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "user.created", resource: "user", resourceId: user.id, after: { email: user.email, role: user.role } } });
      return user;
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") throw new ConflictException("Email tersebut sudah terdaftar di workspace ini.");
      throw error;
    }
  }

  async setActive(auth: AuthContext, userId: string, input: SetUserActiveDto) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat mengubah status anggota.");
    if (userId === auth.userId && !input.active) throw new ForbiddenException("Akun yang sedang digunakan tidak dapat menonaktifkan dirinya sendiri.");
    const user = await this.prisma.client.user.findFirst({ where: { id: userId, tenantId: auth.tenantId } });
    if (!user) throw new NotFoundException("Anggota tidak ditemukan.");
    if (user.role === "OWNER" && !input.active && auth.role !== "owner") throw new ForbiddenException("Hanya owner yang dapat menonaktifkan akun owner lain.");
    if (user.role === "OWNER" && !input.active) {
      const count = await this.prisma.client.user.count({ where: { tenantId: auth.tenantId, role: "OWNER", active: true } });
      if (count <= 1) throw new ForbiddenException("Workspace harus memiliki setidaknya satu owner aktif.");
    }
    const updated = await this.prisma.client.user.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: userId } }, data: { active: input.active }, select: { id: true, email: true, name: true, role: true, active: true } });
    await this.prisma.client.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: input.active ? "user.activated" : "user.deactivated", resource: "user", resourceId: userId, before: { active: user.active }, after: { active: updated.active } } });
    return updated;
  }
}
