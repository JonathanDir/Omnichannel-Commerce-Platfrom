import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { AuthService, SESSION_COOKIE } from "./auth.service";

export interface AuthContext {
  tenantId: string;
  userId: string;
  role: string;
}

export interface AuthenticatedRequest extends Request {
  auth: AuthContext;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) this.assertTrustedOrigin(request.headers.origin);
    const session = await this.authService.currentUser(request.cookies?.[SESSION_COOKIE]);
    request.auth = {
      tenantId: session.workspace.id,
      userId: session.user.id,
      role: session.user.role,
    };
    return true;
  }

  private assertTrustedOrigin(origin?: string) {
    const expected = process.env.APP_URL ?? "http://localhost:3000";
    try {
      if (!origin || new URL(origin).origin !== new URL(expected).origin) throw new ForbiddenException("Asal permintaan tidak diizinkan.");
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      throw new ForbiddenException("Asal permintaan tidak diizinkan.");
    }
  }
}
