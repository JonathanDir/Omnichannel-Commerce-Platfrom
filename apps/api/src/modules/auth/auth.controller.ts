import { Body, Controller, Get, Headers, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import type { Request, Response } from "express";
import { LoginDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { SESSION_COOKIE } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  async login(@Body() body: LoginDto, @Headers("origin") origin: string | undefined, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(origin);
    const result = await this.authService.login(body.workspaceSlug, body.email, body.password);
    response.cookie(SESSION_COOKIE, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/api/v1",
      expires: result.expiresAt,
    });
    return { user: result.user, workspace: result.workspace, expiresAt: result.expiresAt };
  }

  @Get("me")
  currentUser(@Req() request: Request) {
    return this.authService.currentUser(request.cookies?.[SESSION_COOKIE]);
  }

  @Post("logout")
  async logout(@Req() request: Request, @Headers("origin") origin: string | undefined, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(origin);
    await this.authService.logout(request.cookies?.[SESSION_COOKIE]);
    response.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/v1" });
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
