import { Controller, Get } from "@nestjs/common";
import { CapabilityService } from "./capability.service";

@Controller("integrations/capabilities")
export class CapabilitiesController {
  constructor(private readonly capabilityService: CapabilityService) {}

  @Get()
  listCapabilities() {
    return { mode: "mock", liveOperationsEnabled: false, data: this.capabilityService.list() };
  }
}
