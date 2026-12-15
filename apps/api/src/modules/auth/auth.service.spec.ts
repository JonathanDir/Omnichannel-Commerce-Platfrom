import { hashPassword, verifyPassword } from "./auth.service";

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
