import { hashPassword, verifyPassword } from "./auth.service";
import { AuthService } from "./auth.service";
import { PrismaService } from "../database/prisma.service";
import { UnauthorizedException } from "@nestjs/common";
import nodemailer from "nodemailer";

function createAuthServiceMock(overrides: Record<string, unknown> = {}) {
  const tx = {
    passwordResetToken: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    user: { update: jest.fn().mockResolvedValue({}) },
    session: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
  };
  const prisma = {
    client: {
      authRateLimit: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
      $queryRawUnsafe: jest.fn().mockResolvedValue([{ hits: 1 }]),
      user: { update: tx.user.update },
      $transaction: jest.fn((callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx)),
    },
    user: { findFirst: jest.fn() },
    session: { create: jest.fn().mockResolvedValue({}) },
    passwordResetToken: {
      count: jest.fn().mockResolvedValue(0),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      create: jest.fn().mockResolvedValue({}),
      findUnique: jest.fn(),
    },
    ...overrides,
  } as unknown as PrismaService;
  return { service: new AuthService(prisma), prisma, tx };
}

describe("password handling", () => {
  it("verifies only the matching password", () => {
    const digest = hashPassword("a-long-test-password");
    expect(verifyPassword("a-long-test-password", digest)).toBe(true);
    expect(verifyPassword("wrong-password", digest)).toBe(false);
  });

  it("rejects unsupported password hash formats", () => {
    expect(verifyPassword("anything", "plain-text-password")).toBe(false);
  });
});

describe("AuthService login and recovery", () => {
  it("creates a server-side session for an active approved workspace user", async () => {
    const { service, prisma } = createAuthServiceMock();
    const password = "a-long-test-password";
    const user = {
      id: "user-1", name: "Test User", email: "user@example.test", role: "OWNER", active: true,
      approvalStatus: "APPROVED", passwordHash: hashPassword(password),
      tenant: { id: "tenant-1", name: "Test Workspace", slug: "test-workspace" },
    };
    jest.mocked(prisma.user.findFirst).mockResolvedValue(user as never);

    const result = await service.login("TEST-WORKSPACE", "USER@example.test", password, "127.0.0.1");

    expect(result.user).toEqual({ id: "user-1", name: "Test User", email: "user@example.test", role: "owner" });
    expect(result.workspace.slug).toBe("test-workspace");
    expect(result.token).toHaveLength(43);
    expect(prisma.session.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ userId: "user-1", expiresAt: expect.any(Date) }) }));
  });

  it("rejects inactive or unapproved users without creating a session", async () => {
    const { service, prisma } = createAuthServiceMock();
    jest.mocked(prisma.user.findFirst).mockResolvedValue({
      id: "user-1", passwordHash: hashPassword("a-long-test-password"), active: false,
      approvalStatus: "PENDING", tenant: { id: "tenant-1", name: "Test Workspace", slug: "test-workspace" },
    } as never);

    await expect(service.login("test-workspace", "user@example.test", "a-long-test-password")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it("stores a one-time reset token digest and sends the raw token only by email", async () => {
    const previous = { key: process.env.RESEND_API_KEY, from: process.env.AUTH_EMAIL_FROM, app: process.env.APP_URL };
    process.env.RESEND_API_KEY = "test-resend-key";
    process.env.AUTH_EMAIL_FROM = "IPTEKNESIA <auth@example.test>";
    process.env.APP_URL = "http://localhost:3000";
    const { service, prisma } = createAuthServiceMock();
    const user = { id: "user-1", email: "user@example.test", tenant: { slug: "test-workspace" } };
    jest.mocked(prisma.user.findFirst).mockResolvedValue(user as never);
    const fetch = jest.spyOn(global, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));

    try {
      await expect(service.requestPasswordReset("user@example.test", "test-workspace", "127.0.0.1")).resolves.toEqual({ accepted: true });
      const createCall = jest.mocked(prisma.passwordResetToken.create).mock.calls[0]?.[0] as { data: { tokenHash: string; expiresAt: Date } };
      const request = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body)) as { to: string[]; text: string };
      const resetLink = request.text.match(/https?:\/\/[^\s]+/)?.[0];
      const resetToken = resetLink ? new URL(resetLink).hash.slice(1).replace(/^token=/, "") : "";
      expect(request.to).toEqual(["user@example.test"]);
      expect(resetToken).toHaveLength(43);
      expect(createCall.data.tokenHash).not.toBe(resetToken);
      expect(createCall.data.expiresAt.getTime()).toBeGreaterThan(Date.now());
    } finally {
      fetch.mockRestore();
      if (previous.key === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = previous.key;
      if (previous.from === undefined) delete process.env.AUTH_EMAIL_FROM; else process.env.AUTH_EMAIL_FROM = previous.from;
      if (previous.app === undefined) delete process.env.APP_URL; else process.env.APP_URL = previous.app;
    }
  });

  it("sends reset emails to Mailtrap sandbox SMTP in development", async () => {
    const environmentKeys = ["NODE_ENV", "AUTH_EMAIL_PROVIDER", "AUTH_EMAIL_FROM", "MAILTRAP_SANDBOX_HOST", "MAILTRAP_SANDBOX_PORT", "MAILTRAP_SANDBOX_USER", "MAILTRAP_SANDBOX_PASSWORD"] as const;
    const previous = Object.fromEntries(environmentKeys.map((key) => [key, process.env[key]]));
    process.env.NODE_ENV = "development";
    process.env.AUTH_EMAIL_PROVIDER = "mailtrap-sandbox";
    process.env.AUTH_EMAIL_FROM = "IPTEKNESIA <test@example.test>";
    process.env.MAILTRAP_SANDBOX_HOST = "sandbox.smtp.mailtrap.io";
    process.env.MAILTRAP_SANDBOX_PORT = "2525";
    process.env.MAILTRAP_SANDBOX_USER = "sandbox-user";
    process.env.MAILTRAP_SANDBOX_PASSWORD = "sandbox-password";
    const { service, prisma } = createAuthServiceMock();
    jest.mocked(prisma.user.findFirst).mockResolvedValue({ id: "user-1", email: "user@example.test", tenant: { slug: "test-workspace" } } as never);
    const sendMail = jest.fn().mockResolvedValue({ messageId: "sandbox-message" });
    const createTransport = jest.spyOn(nodemailer, "createTransport").mockReturnValue({ sendMail } as never);

    try {
      await expect(service.requestPasswordReset("user@example.test", "test-workspace", "127.0.0.1")).resolves.toEqual({ accepted: true });
      expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ host: "sandbox.smtp.mailtrap.io", port: 2525, secure: false, auth: { user: "sandbox-user", pass: "sandbox-password" } }));
      expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: "IPTEKNESIA <test@example.test>", to: "user@example.test", subject: "Atur ulang kata sandi IPTEKNESIA", text: expect.stringContaining("/reset-password#token=") }));
    } finally {
      createTransport.mockRestore();
      for (const key of environmentKeys) {
        const value = previous[key];
        if (value === undefined) delete process.env[key]; else process.env[key] = value;
      }
    }
  });

  it("never enables Mailtrap sandbox email in production", async () => {
    const previous = { nodeEnv: process.env.NODE_ENV, provider: process.env.AUTH_EMAIL_PROVIDER, from: process.env.AUTH_EMAIL_FROM, host: process.env.MAILTRAP_SANDBOX_HOST, port: process.env.MAILTRAP_SANDBOX_PORT, user: process.env.MAILTRAP_SANDBOX_USER, password: process.env.MAILTRAP_SANDBOX_PASSWORD };
    process.env.NODE_ENV = "production";
    process.env.AUTH_EMAIL_PROVIDER = "mailtrap-sandbox";
    process.env.AUTH_EMAIL_FROM = "IPTEKNESIA <test@example.test>";
    process.env.MAILTRAP_SANDBOX_HOST = "sandbox.smtp.mailtrap.io";
    process.env.MAILTRAP_SANDBOX_PORT = "2525";
    process.env.MAILTRAP_SANDBOX_USER = "sandbox-user";
    process.env.MAILTRAP_SANDBOX_PASSWORD = "sandbox-password";
    const { service } = createAuthServiceMock();

    try {
      expect(service.passwordResetEmailAvailable()).toBe(false);
    } finally {
      if (previous.nodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous.nodeEnv;
      if (previous.provider === undefined) delete process.env.AUTH_EMAIL_PROVIDER; else process.env.AUTH_EMAIL_PROVIDER = previous.provider;
      if (previous.from === undefined) delete process.env.AUTH_EMAIL_FROM; else process.env.AUTH_EMAIL_FROM = previous.from;
      if (previous.host === undefined) delete process.env.MAILTRAP_SANDBOX_HOST; else process.env.MAILTRAP_SANDBOX_HOST = previous.host;
      if (previous.port === undefined) delete process.env.MAILTRAP_SANDBOX_PORT; else process.env.MAILTRAP_SANDBOX_PORT = previous.port;
      if (previous.user === undefined) delete process.env.MAILTRAP_SANDBOX_USER; else process.env.MAILTRAP_SANDBOX_USER = previous.user;
      if (previous.password === undefined) delete process.env.MAILTRAP_SANDBOX_PASSWORD; else process.env.MAILTRAP_SANDBOX_PASSWORD = previous.password;
    }
  });

  it("consumes reset tokens once, changes the password, and revokes existing sessions", async () => {
    const { service, prisma, tx } = createAuthServiceMock();
    jest.mocked(prisma.passwordResetToken.findUnique).mockResolvedValue({
      id: "reset-1", userId: "user-1", consumedAt: null, expiresAt: new Date(Date.now() + 60_000),
    } as never);

    await expect(service.resetPassword("a-valid-reset-token-value-123456", "new-long-password-123")).resolves.toEqual({ success: true });

    expect(tx.passwordResetToken.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: "reset-1", consumedAt: null }) }));
    expect(tx.user.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "user-1" }, data: { passwordHash: expect.stringMatching(/^scrypt\$/) } }));
    expect(tx.session.deleteMany).toHaveBeenCalledWith({ where: { userId: "user-1" } });
  });
});
