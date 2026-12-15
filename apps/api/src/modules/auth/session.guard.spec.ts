import { ForbiddenException } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { SessionGuard } from "./session.guard";

describe("SessionGuard", () => {
  const sessionService = { currentUser: jest.fn().mockResolvedValue({ workspace: { id: "tenant-a" }, user: { id: "user-a", role: "owner" } }) };
  const guard = new SessionGuard(sessionService as never);

  it("requires a trusted Origin for cookie-authenticated writes", async () => {
    const request = { method: "POST", headers: { origin: "https://untrusted.example" }, cookies: {} };
    const context = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
    expect(sessionService.currentUser).not.toHaveBeenCalled();
  });

  it("attaches the tenant and user from a valid session to a read request", async () => {
    const request = { method: "GET", headers: {}, cookies: { ipteknesia_session: "opaque" }, auth: undefined as unknown };
    const context = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
    expect(await guard.canActivate(context)).toBe(true);
    expect(request.auth).toEqual({ tenantId: "tenant-a", userId: "user-a", role: "owner" });
  });
});
