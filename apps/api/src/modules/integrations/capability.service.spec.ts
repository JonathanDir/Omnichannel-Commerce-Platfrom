import { CapabilityService } from "./capability.service";

describe("CapabilityService", () => {
  const service = new CapabilityService();

  it("lists the four PRD channels without claiming a live connection", () => {
    const capabilities = service.list();
    expect(capabilities.map(({ channel }) => channel)).toEqual(["shopee", "tokopedia", "tiktok_shop", "blibli"]);
    expect(capabilities.every(({ connection }) => connection !== "connected")).toBe(true);
  });

  it("marks chat as unverified or mock-only until an official gate is passed", () => {
    expect(service.list().every(({ chat }) => chat === "unverified" || chat === "mock_only")).toBe(true);
  });
});
