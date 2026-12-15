import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const SESSION_COOKIE = "ipteknesia_session";

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const derived = scryptSync(password, salt, 64, { N: 16_384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, encoded: string) {
  const [scheme, salt, digest] = encoded.split("$");
  if (scheme !== "scrypt" || !salt || !digest || !/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(digest)) return false;
  const expected = Buffer.from(digest, "hex");
  const actual = scryptSync(password, salt, expected.length, { N: 16_384, r: 8, p: 1 });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(workspaceSlug: string, email: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: { email: email.trim().toLowerCase(), active: true, tenant: { slug: workspaceSlug.trim().toLowerCase() } },
      include: { tenant: { select: { id: true, name: true, slug: true } } },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) throw new UnauthorizedException("Email, workspace, atau kata sandi tidak sesuai.");

    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.session.create({ data: { userId: user.id, tokenHash: tokenHash(token), expiresAt } });

    return {
      token,
      expiresAt,
      user: { id: user.id, name: user.name, email: user.email, role: user.role.toLowerCase() },
      workspace: user.tenant,
    };
  }

  async currentUser(token?: string) {
    if (!token) throw new UnauthorizedException("Silakan masuk untuk melanjutkan.");
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: tokenHash(token) },
      include: { user: { include: { tenant: { select: { id: true, name: true, slug: true } } } } },
    });
    if (!session || session.expiresAt <= new Date() || !session.user.active) {
      if (session) await this.prisma.session.delete({ where: { id: session.id } });
      throw new UnauthorizedException("Sesi tidak berlaku. Silakan masuk kembali.");
    }

    return {
      user: { id: session.user.id, name: session.user.name, email: session.user.email, role: session.user.role.toLowerCase() },
      workspace: session.user.tenant,
      expiresAt: session.expiresAt,
    };
  }

  async logout(token?: string) {
    if (token) await this.prisma.session.deleteMany({ where: { tokenHash: tokenHash(token) } });
  }
}
