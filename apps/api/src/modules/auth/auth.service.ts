import { createHash, createPublicKey, createVerify, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import nodemailer from "nodemailer";
import { PrismaService } from "../database/prisma.service";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;
export const SESSION_COOKIE = "ipteknesia_session";
export const GOOGLE_STATE_COOKIE = "ipteknesia_google_state";
export const GOOGLE_NONCE_COOKIE = "ipteknesia_google_nonce";
export const GOOGLE_VERIFIER_COOKIE = "ipteknesia_google_verifier";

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

type GoogleJwk = JsonWebKey & { kid?: string };
let cachedGoogleKeys: GoogleJwk[] = [];
let cachedGoogleKeysUntil = 0;
let rateLimitCleanupAfter = 0;
async function fetchGoogleKeys() {
  if (cachedGoogleKeysUntil > Date.now() && cachedGoogleKeys.length) return cachedGoogleKeys;
  const response = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!response.ok) throw new ServiceUnavailableException("Tidak dapat memverifikasi identitas Google sekarang.");
  const result = await response.json() as { keys?: GoogleJwk[] };
  if (!result.keys?.length) throw new ServiceUnavailableException("Kunci verifikasi Google tidak tersedia.");
  const maxAge = Number(response.headers.get("cache-control")?.match(/max-age=(\d+)/)?.[1] ?? 300);
  cachedGoogleKeys = result.keys;
  cachedGoogleKeysUntil = Date.now() + Math.max(60, maxAge) * 1000;
  return cachedGoogleKeys;
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  private passwordResetEmailProvider(): "resend" | "mailtrap-sandbox" | null {
    const provider = process.env.AUTH_EMAIL_PROVIDER;
    if (provider === "mailtrap-sandbox") {
      if (process.env.NODE_ENV === "production") return null;
      if (!process.env.MAILTRAP_SANDBOX_HOST || !process.env.MAILTRAP_SANDBOX_PORT || !process.env.MAILTRAP_SANDBOX_USER || !process.env.MAILTRAP_SANDBOX_PASSWORD || !process.env.AUTH_EMAIL_FROM) return null;
      const port = Number(process.env.MAILTRAP_SANDBOX_PORT);
      return Number.isInteger(port) && port > 0 && port <= 65535 ? "mailtrap-sandbox" : null;
    }
    if ((provider === "resend" || !provider) && process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM) return "resend";
    return null;
  }

  passwordResetEmailAvailable() {
    return this.passwordResetEmailProvider() !== null;
  }

  private async enforceRateLimit(scope: string, identity: string, maximum: number, windowMs: number) {
    const now = new Date();
    if (now.getTime() > rateLimitCleanupAfter) {
      rateLimitCleanupAfter = now.getTime() + 60 * 60 * 1000;
      await this.prisma.client.authRateLimit.deleteMany({ where: { updatedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } } });
    }
    const cutoff = new Date(now.getTime() - windowMs);
    const key = tokenHash(`${scope}:${identity}`);
    const rows = await this.prisma.client.$queryRawUnsafe<Array<{ hits: number }>>(
      `INSERT INTO "AuthRateLimit" ("key", "hits", "windowStartedAt", "updatedAt") VALUES ($1, 1, $2, $2)
       ON CONFLICT ("key") DO UPDATE SET
         "hits" = CASE WHEN "AuthRateLimit"."windowStartedAt" <= $3 THEN 1 ELSE "AuthRateLimit"."hits" + 1 END,
         "windowStartedAt" = CASE WHEN "AuthRateLimit"."windowStartedAt" <= $3 THEN $2 ELSE "AuthRateLimit"."windowStartedAt" END,
         "updatedAt" = $2
       RETURNING "hits"`, key, now, cutoff,
    );
    if ((rows[0]?.hits ?? maximum + 1) > maximum) throw new HttpException("Terlalu banyak percobaan. Tunggu beberapa menit sebelum mencoba lagi.", HttpStatus.TOO_MANY_REQUESTS);
  }

  async register(input: { name: string; email: string; workspaceSlug: string; password: string; acceptedTerms: boolean }, clientIp = "unknown") {
    await this.enforceRateLimit("register-email", input.email.trim().toLowerCase(), 5, 60 * 60 * 1000);
    if (clientIp !== "unknown") await this.enforceRateLimit("register-ip", clientIp, 20, 60 * 60 * 1000);
    if (!input.acceptedTerms) throw new BadRequestException("Persetujuan penggunaan aplikasi wajib dicentang.");
    const tenant = await this.prisma.tenant.findUnique({ where: { slug: input.workspaceSlug.trim().toLowerCase() }, select: { id: true } });
    // Keep workspace lookup neutral to avoid exposing which workspace codes exist.
    if (!tenant) return { accepted: true };
    try {
      await this.prisma.client.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { tenantId: tenant.id, name: input.name.trim(), email: input.email.trim().toLowerCase(), passwordHash: hashPassword(input.password), role: "VIEWER", active: false, approvalStatus: "PENDING" } });
        await tx.auditEvent.create({ data: { tenantId: tenant.id, actorId: user.id, action: "user.access_requested", resource: "user", resourceId: user.id, after: { role: user.role, approvalStatus: user.approvalStatus, method: "email_password" } } });
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") throw new ConflictException("Permintaan akses sudah pernah diajukan. Hubungi administrator workspace.");
      throw error;
    }
    return { accepted: true };
  }

  async requestPasswordReset(emailInput: string, workspaceSlug?: string, clientIp = "unknown") {
    await this.enforceRateLimit("reset-email", emailInput.trim().toLowerCase(), 3, 60 * 60 * 1000);
    if (clientIp !== "unknown") await this.enforceRateLimit("reset-ip", clientIp, 10, 60 * 60 * 1000);
    const emailProvider = this.passwordResetEmailProvider();
    if (!emailProvider) throw new ServiceUnavailableException("Layanan email pemulihan belum dikonfigurasi.");
    const user = await this.prisma.user.findFirst({
      where: { email: emailInput.trim().toLowerCase(), active: true, approvalStatus: "APPROVED", ...(workspaceSlug ? { tenant: { slug: workspaceSlug.trim().toLowerCase() } } : {}) },
      include: { tenant: { select: { slug: true } } },
    });
    if (!user) return { accepted: true };
    const since = new Date(Date.now() - 60 * 60 * 1000);
    if (await this.prisma.passwordResetToken.count({ where: { userId: user.id, createdAt: { gte: since } } }) >= 3) return { accepted: true };
    const token = randomBytes(32).toString("base64url");
    const tokenDigest = tokenHash(token);
    await this.prisma.passwordResetToken.deleteMany({ where: { userId: user.id, consumedAt: null } });
    await this.prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: tokenDigest, expiresAt: new Date(Date.now() + RESET_TTL_MS) } });
    let resetUrl: URL;
    try {
      resetUrl = new URL("/reset-password", process.env.APP_URL ?? "http://localhost:3000");
    } catch {
      await this.prisma.passwordResetToken.deleteMany({ where: { tokenHash: tokenDigest } });
      throw new ServiceUnavailableException("Alamat aplikasi untuk email pemulihan belum dikonfigurasi dengan aman.");
    }
    if (!(["http:", "https:"].includes(resetUrl.protocol)) || (process.env.NODE_ENV === "production" && resetUrl.protocol !== "https:")) {
      await this.prisma.passwordResetToken.deleteMany({ where: { tokenHash: tokenDigest } });
      throw new ServiceUnavailableException("Alamat aplikasi untuk email pemulihan belum dikonfigurasi dengan aman.");
    }
    resetUrl.hash = new URLSearchParams({ token }).toString();
    try {
      const text = `Gunakan tautan ini dalam 30 menit untuk mengatur ulang kata sandi Anda: ${resetUrl.toString()}\nJika Anda tidak meminta perubahan ini, abaikan email ini.`;
      if (emailProvider === "mailtrap-sandbox") {
        const port = Number(process.env.MAILTRAP_SANDBOX_PORT);
        const transport = nodemailer.createTransport({
          host: process.env.MAILTRAP_SANDBOX_HOST,
          port,
          secure: port === 465,
          auth: { user: process.env.MAILTRAP_SANDBOX_USER, pass: process.env.MAILTRAP_SANDBOX_PASSWORD },
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 10_000,
        });
        await transport.sendMail({ from: process.env.AUTH_EMAIL_FROM, to: user.email, subject: "Atur ulang kata sandi IPTEKNESIA", text });
      } else {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          signal: AbortSignal.timeout(10_000),
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: process.env.AUTH_EMAIL_FROM, to: [user.email], subject: "Atur ulang kata sandi IPTEKNESIA", text }),
        });
        if (!response.ok) throw new Error("Email provider rejected the message.");
      }
    } catch {
      await this.prisma.passwordResetToken.deleteMany({ where: { tokenHash: tokenDigest } });
      throw new ServiceUnavailableException("Email pemulihan belum dapat dikirim. Coba lagi nanti.");
    }
    return { accepted: true };
  }

  async resetPassword(token: string, password: string) {
    const digest = tokenHash(token);
    const reset = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash: digest } });
    if (!reset || reset.consumedAt || reset.expiresAt <= new Date()) throw new BadRequestException("Tautan reset tidak berlaku atau sudah kedaluwarsa. Minta tautan baru.");
    await this.prisma.client.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({ where: { id: reset.id, consumedAt: null, expiresAt: { gt: new Date() } }, data: { consumedAt: new Date() } });
      if (claimed.count !== 1) throw new BadRequestException("Tautan reset sudah digunakan atau kedaluwarsa.");
      await tx.user.update({ where: { id: reset.userId }, data: { passwordHash: hashPassword(password) } });
      await tx.session.deleteMany({ where: { userId: reset.userId } });
    });
    return { success: true };
  }

  googleConfiguration() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) throw new ServiceUnavailableException("Google Sign-In belum dikonfigurasi.");
    return { clientId, clientSecret, redirectUri: `${process.env.API_URL ?? "http://localhost:4000"}/api/v1/auth/google/callback` };
  }

  async completeGoogleSignIn(input: { code: string; nonce: string; verifier: string; workspaceSlug?: string }) {
    const config = this.googleConfiguration();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: input.code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri, grant_type: "authorization_code", code_verifier: input.verifier }) });
    if (!tokenResponse.ok) throw new UnauthorizedException("Google Sign-In tidak berhasil. Silakan coba lagi.");
    const tokenData = await tokenResponse.json() as { id_token?: string };
    if (!tokenData.id_token) throw new UnauthorizedException("Google tidak mengembalikan identitas yang dapat diverifikasi.");
    const claims = await this.verifyGoogleIdToken(tokenData.id_token, config.clientId, input.nonce);
    if (!input.workspaceSlug) return { state: "workspace_required" as const };
    const tenant = await this.prisma.tenant.findUnique({ where: { slug: input.workspaceSlug.trim().toLowerCase() }, select: { id: true } });
    if (!tenant) return { state: "workspace_required" as const };
    let user = await this.prisma.user.findFirst({ where: { tenantId: tenant.id, email: claims.email } });
    if (!user) {
      user = await this.prisma.user.create({ data: { tenantId: tenant.id, email: claims.email, name: claims.name || claims.email.split("@")[0], passwordHash: hashPassword(randomBytes(32).toString("hex")), role: "VIEWER", active: false, approvalStatus: "PENDING", googleSubject: claims.sub } });
      await this.prisma.client.auditEvent.create({ data: { tenantId: tenant.id, actorId: user.id, action: "user.access_requested", resource: "user", resourceId: user.id, after: { role: user.role, approvalStatus: user.approvalStatus, method: "google" } } });
      return { state: "pending" as const };
    }
    if (user.googleSubject && user.googleSubject !== claims.sub) throw new ConflictException("Akun Google tidak cocok dengan akun workspace ini.");
    if (!user.googleSubject) user = await this.prisma.user.update({ where: { id: user.id }, data: { googleSubject: claims.sub } });
    if (user.approvalStatus === "PENDING") return { state: "pending" as const };
    if (user.approvalStatus !== "APPROVED" || !user.active) throw new UnauthorizedException("Akun ini belum aktif. Hubungi administrator workspace.");
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.session.create({ data: { userId: user.id, tokenHash: tokenHash(token), expiresAt } });
    const workspace = await this.prisma.tenant.findUniqueOrThrow({ where: { id: tenant.id }, select: { id: true, name: true, slug: true } });
    return { state: "signed_in" as const, token, expiresAt, user: { id: user.id, name: user.name, email: user.email, role: user.role.toLowerCase() }, workspace };
  }

  private async verifyGoogleIdToken(idToken: string, clientId: string, expectedNonce: string) {
    const parts = idToken.split(".");
    if (parts.length !== 3) throw new UnauthorizedException("Token Google tidak valid.");
    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as { kid?: string; alg?: string };
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { iss?: string; aud?: string | string[]; azp?: string; exp?: number; nonce?: string; sub?: string; email?: string; email_verified?: boolean; name?: string };
    const audienceValid = payload.aud === clientId || (Array.isArray(payload.aud) && payload.aud.includes(clientId) && payload.azp === clientId);
    if (!header.kid || header.alg !== "RS256" || !["https://accounts.google.com", "accounts.google.com"].includes(payload.iss ?? "") || !audienceValid || !payload.exp || payload.exp * 1000 <= Date.now() || !expectedNonce || payload.nonce !== expectedNonce || !payload.sub || !payload.email || payload.email_verified !== true) throw new UnauthorizedException("Identitas Google tidak dapat diverifikasi.");
    const keys = await fetchGoogleKeys();
    const jwk = keys.find((key) => key.kid === header.kid);
    if (!jwk) throw new UnauthorizedException("Kunci verifikasi Google tidak ditemukan.");
    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const googleKey = createPublicKey({ key: jwk, format: "jwk" } as Parameters<typeof createPublicKey>[0]);
    if (!verifier.verify(googleKey, Buffer.from(parts[2], "base64url"))) throw new UnauthorizedException("Tanda tangan identitas Google tidak valid.");
    return { sub: payload.sub, email: payload.email.trim().toLowerCase(), name: payload.name };
  }

  async login(workspaceSlug: string, email: string, password: string, clientIp = "unknown") {
    await this.enforceRateLimit("login-email", email.trim().toLowerCase(), 10, 15 * 60 * 1000);
    if (clientIp !== "unknown") await this.enforceRateLimit("login-ip", clientIp, 30, 15 * 60 * 1000);
    const user = await this.prisma.user.findFirst({
      where: { email: email.trim().toLowerCase(), tenant: { slug: workspaceSlug.trim().toLowerCase() } },
      include: { tenant: { select: { id: true, name: true, slug: true } } },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) throw new UnauthorizedException("Email, workspace, atau kata sandi tidak sesuai.");
    if (user.approvalStatus === "PENDING") throw new UnauthorizedException("Akun menunggu persetujuan administrator workspace.");
    if (user.approvalStatus !== "APPROVED" || !user.active) throw new UnauthorizedException("Akun workspace belum aktif. Hubungi administrator.");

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
    if (!session || session.expiresAt <= new Date() || !session.user.active || session.user.approvalStatus !== "APPROVED") {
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
