import { Body, Controller, Post, Req, UseGuards } from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/session.guard";
import { SessionGuard } from "../auth/session.guard";
import { MockInboundDto } from "./mock-inbound.dto";
import { MockProviderService } from "./mock-provider.service";

@Controller("integrations/mock")
@UseGuards(SessionGuard)
export class MockProviderController {
  constructor(private readonly mockProvider: MockProviderService) {}

  @Post("inbound-messages")
  receiveInbound(@Req() request: AuthenticatedRequest, @Body() body: MockInboundDto) {
    return this.mockProvider.receiveInbound(request.auth, body);
  }
}
