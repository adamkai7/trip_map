import { describe, expect, it } from "vitest";
import {
  ACCESS_LIST_SYNC_COOLDOWN_MS,
  shouldRunAccessListSync,
} from "@/lib/access-sync";

describe("shouldRunAccessListSync", () => {
  it("always runs when forced", () => {
    expect(shouldRunAccessListSync({ force: true, now: 1000, lastAttemptAt: 999 })).toBe(true);
  });

  it("skips inside the cooldown", () => {
    expect(
      shouldRunAccessListSync({
        now: ACCESS_LIST_SYNC_COOLDOWN_MS - 1,
        lastAttemptAt: 0,
      }),
    ).toBe(false);
  });

  it("runs after the cooldown", () => {
    expect(
      shouldRunAccessListSync({
        now: ACCESS_LIST_SYNC_COOLDOWN_MS,
        lastAttemptAt: 0,
      }),
    ).toBe(true);
  });
});