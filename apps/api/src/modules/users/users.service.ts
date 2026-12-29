import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { hashPassword } from "../auth/auth.service";
import type { AuthContext } from "../auth/session.guard";
import { PrismaService } from "../database/prisma.service";
import type { CreateUserDto, SetUserActiveDto, SetUserRoleDto, UpdateUserProfileDto } from "./user.dto";
import { workspaceRoleDefinitions } from "./role-definitions";

const adminRoles = ["owner", "admin"];

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(auth: AuthContext) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat melihat daftar anggota.");
    const data = await this.prisma.client.user.findMany({ where: { tenantId: auth.tenantId }, select: { id: true, email: true, name: true, role: true, active: true, approvalStatus: true, createdAt: true }, orderBy: { createdAt: "asc" } });
    return { data };
  }

  async roles(auth: AuthContext) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat melihat role workspace.");
    return { data: workspaceRoleDefinitions };
  }

  async create(auth: AuthContext, input: CreateUserDto) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat menambah anggota.");
    try {
      return await this.prisma.client.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { tenantId: auth.tenantId, email: input.email.trim().toLowerCase(), name: input.name.trim(), passwordHash: hashPassword(input.password), role: input.role }, select: { id: true, email: true, name: true, role: true, active: true, createdAt: true } });
        await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "user.created", resource: "user", resourceId: user.id, after: { email: user.email, role: user.role } } });
        return user;
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") throw new ConflictException("Email tersebut sudah terdaftar di workspace ini.");
      throw error;
    }
  }

  async updateProfile(auth: AuthContext, userId: string, input: UpdateUserProfileDto) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat mengubah profil anggota.");
    const name = input.name.trim();
    if (name.length < 2) throw new BadRequestException("Nama minimal 2 karakter.");
    const user = await this.prisma.client.user.findFirst({ where: { id: userId, tenantId: auth.tenantId }, select: { id: true, name: true } });
    if (!user) throw new NotFoundException("Anggota tidak ditemukan.");
    return this.prisma.client.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: userId } }, data: { name }, select: { id: true, email: true, name: true, role: true, active: true, createdAt: true } });
      if (user.name !== name) await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "user.profile_updated", resource: "user", resourceId: userId, before: { name: user.name }, after: { name } } });
      return updated;
    });
  }

  async setRole(auth: AuthContext, userId: string, input: SetUserRoleDto) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat mengubah role anggota.");
    if (userId === auth.userId) throw new ForbiddenException("Role akun yang sedang digunakan tidak dapat diubah dari sesi ini.");
    const user = await this.prisma.client.user.findFirst({ where: { id: userId, tenantId: auth.tenantId } });
    if (!user) throw new NotFoundException("Anggota tidak ditemukan.");
    if ((user.role === "OWNER" || input.role === "OWNER") && auth.role !== "owner") throw new ForbiddenException("Perubahan role Owner hanya dapat dilakukan oleh Owner.");
    if (user.role === input.role) return { id: user.id, email: user.email, name: user.name, role: user.role, active: user.active };
    if (user.role === "OWNER" && user.active) {
      const activeOwners = await this.prisma.client.user.count({ where: { tenantId: auth.tenantId, role: "OWNER", active: true } });
      if (activeOwners <= 1) throw new ForbiddenException("Workspace harus memiliki setidaknya satu owner aktif.");
    }
    return this.prisma.client.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId } });
      const updated = await tx.user.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: userId } }, data: { role: input.role }, select: { id: true, email: true, name: true, role: true, active: true } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: "user.role_changed", resource: "user", resourceId: userId, before: { role: user.role }, after: { role: updated.role } } });
      return updated;
    });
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
    return this.prisma.client.$transaction(async (tx) => {
      if (!input.active) await tx.session.deleteMany({ where: { userId } });
      const updated = await tx.user.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: userId } }, data: { active: input.active }, select: { id: true, email: true, name: true, role: true, active: true } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: input.active ? "user.activated" : "user.deactivated", resource: "user", resourceId: userId, before: { active: user.active }, after: { active: updated.active } } });
      return updated;
    });
  }

  async setApproval(auth: AuthContext, userId: string, input: { status: "APPROVED" | "REJECTED" }) {
    if (!adminRoles.includes(auth.role)) throw new ForbiddenException("Hanya owner/admin yang dapat meninjau permintaan akses.");
    const user = await this.prisma.client.user.findFirst({ where: { id: userId, tenantId: auth.tenantId } });
    if (!user) throw new NotFoundException("Permintaan akses tidak ditemukan.");
    if (user.approvalStatus !== "PENDING") throw new ConflictException("Permintaan ini sudah ditinjau.");
    return this.prisma.client.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { tenantId_id: { tenantId: auth.tenantId, id: userId } }, data: { approvalStatus: input.status, active: input.status === "APPROVED" }, select: { id: true, email: true, name: true, role: true, active: true, approvalStatus: true, createdAt: true } });
      await tx.auditEvent.create({ data: { tenantId: auth.tenantId, actorId: auth.userId, action: input.status === "APPROVED" ? "user.access_approved" : "user.access_rejected", resource: "user", resourceId: userId, before: { approvalStatus: user.approvalStatus }, after: { approvalStatus: updated.approvalStatus, active: updated.active } } });
      return updated;
    });
  }
}
