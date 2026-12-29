import { Body, Controller, Get, Headers, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import type { Request, Response } from "express";
import { LoginDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { SESSION_COOKIE } from "./auth.service";
import { ForgotPasswordDto, RegisterDto, ResetPasswordDto } from "./auth.dto";
import { GOOGLE_NONCE_COOKIE, GOOGLE_STATE_COOKIE, GOOGLE_VERIFIER_COOKIE } from "./auth.service";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Query } from "@nestjs/common";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("providers")
  providers() {
    return { google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), emailReset: this.authService.passwordResetEmailAvailable() };
  }

  @Post("login")
  async login(@Req() request: Request, @Body() body: LoginDto, @Headers("origin") origin: string | undefined, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(origin);
    const result = await this.authService.login(body.workspaceSlug, body.email, body.password, request.socket.remoteAddress);
    response.cookie(SESSION_COOKIE, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/v1",
      expires: result.expiresAt,
    });
    return { user: result.user, workspace: result.workspace, expiresAt: result.expiresAt };
  }

  @Post("register")
  async register(@Req() request: Request, @Body() body: RegisterDto, @Headers("origin") origin: string | undefined) {
    this.assertTrustedOrigin(origin);
    await this.authService.register(body, request.socket.remoteAddress);
    return { accepted: true, message: "Jika kode workspace valid, permintaan akses akan ditinjau administrator. Akun baru tidak mendapat akses operasional sebelum disetujui." };
  }

  @Post("forgot-password")
  async forgotPassword(@Req() request: Request, @Body() body: ForgotPasswordDto, @Headers("origin") origin: string | undefined) {
    this.assertTrustedOrigin(origin);
    await this.authService.requestPasswordReset(body.email, body.workspaceSlug, request.socket.remoteAddress);
    return { accepted: true, message: "Jika akun yang cocok tersedia, tautan pengaturan ulang akan dikirim ke email tersebut." };
  }

  @Post("reset-password")
  async resetPassword(@Body() body: ResetPasswordDto, @Headers("origin") origin: string | undefined) {
    this.assertTrustedOrigin(origin);
    return this.authService.resetPassword(body.token, body.password);
  }

  @Get("google/start")
  googleStart(@Query("workspaceSlug") workspaceSlug: string | undefined, @Res() response: Response) {
    const config = this.authService.googleConfiguration();
    const state = randomBytes(32).toString("base64url");
    const nonce = randomBytes(32).toString("base64url");
    const verifier = randomBytes(48).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/api/v1/auth/google", maxAge: 10 * 60 * 1000 };
    response.cookie(GOOGLE_STATE_COOKIE, JSON.stringify({ state, workspaceSlug: workspaceSlug?.trim().toLowerCase() }), cookieOptions);
    response.cookie(GOOGLE_NONCE_COOKIE, nonce, cookieOptions);
    response.cookie(GOOGLE_VERIFIER_COOKIE, verifier, cookieOptions);
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri, response_type: "code", scope: "openid email profile", state, nonce, code_challenge: challenge, code_challenge_method: "S256" }).toString();
    return response.redirect(url.toString());
  }

  @Get("google/callback")
  async googleCallback(@Req() request: Request, @Query("state") state: string | undefined, @Query("code") code: string | undefined, @Res() response: Response) {
    const clear = () => [GOOGLE_STATE_COOKIE, GOOGLE_NONCE_COOKIE, GOOGLE_VERIFIER_COOKIE].forEach((name) => response.clearCookie(name, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/v1/auth/google" }));
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    let context: { state: string; workspaceSlug?: string } | undefined;
    try { context = JSON.parse(request.cookies?.[GOOGLE_STATE_COOKIE] as string) as { state: string; workspaceSlug?: string }; } catch { context = undefined; }
    if (!state || !context?.state || state.length !== context.state.length || !timingSafeEqual(Buffer.from(state), Buffer.from(context.state)) || !code) {
      clear();
      return response.redirect(`${appUrl}/login?authError=google`);
    }
    try {
      const result = await this.authService.completeGoogleSignIn({ code, nonce: request.cookies?.[GOOGLE_NONCE_COOKIE] as string, verifier: request.cookies?.[GOOGLE_VERIFIER_COOKIE] as string, workspaceSlug: context.workspaceSlug });
      clear();
      if (result.state === "signed_in") response.cookie(SESSION_COOKIE, result.token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/v1", expires: result.expiresAt });
      return response.redirect(result.state === "signed_in" ? `${appUrl}/` : `${appUrl}/register?status=${result.state === "pending" ? "pending" : "workspace-required"}`);
    } catch {
      clear();
      return response.redirect(`${appUrl}/login?authError=google`);
    }
  }

  @Get("me")
  currentUser(@Req() request: Request) {
    return this.authService.currentUser(request.cookies?.[SESSION_COOKIE]);
  }

  @Post("logout")
  async logout(@Req() request: Request, @Headers("origin") origin: string | undefined, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(origin);
    await this.authService.logout(request.cookies?.[SESSION_COOKIE]);
    response.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/v1" });
    return { success: true };
  }

  private assertTrustedOrigin(origin?: string) {
    const expected = process.env.APP_URL ?? "http://localhost:3000";
    try {
      if (!origin || new URL(origin).origin !== new URL(expected).origin) throw new UnauthorizedException("Asal permintaan tidak diizinkan.");
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException("Asal permintaan tidak diizinkan.");
    }
  }
}
