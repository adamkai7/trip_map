import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-redirect";

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/trips/abc")).toBe("/trips/abc");
    expect(safeNext("/trips?tab=1")).toBe("/trips?tab=1");
  });

  it("falls back for anything that could leave the site", () => {
    for (const value of [
      null,
      undefined,
      "",
      "trips",
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "javascript:alert(1)",
      "/..//evil.example",
    ]) {
      expect(safeNext(value), String(value)).toBe("/trips");
    }
  });
});
