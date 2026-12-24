import { describe, expect, it } from "vitest";
import { isCronRequest } from "@/lib/cron-auth";
import { sourceUrl } from "@/lib/source-link";

describe("sourceUrl", () => {
  it("downloads the deployed commit", () => {
    expect(
      sourceUrl({ VERCEL_GIT_REPO_OWNER: "me", VERCEL_GIT_REPO_SLUG: "maps", VERCEL_GIT_COMMIT_SHA: "abc123" }),
    ).toBe("https://github.com/me/maps/archive/abc123.tar.gz");
  });

  it("falls back to the repository when the commit is unknown", () => {
    expect(sourceUrl({})).toBe("https://github.com/adamkai7/trip_map");
  });
});

describe("isCronRequest", () => {
  it("accepts only the exact bearer token", () => {
    expect(isCronRequest("Bearer s3cret", "s3cret")).toBe(true);
    for (const header of [null, "", "s3cret", "Bearer wrong", "Bearer s3cret "]) {
      expect(isCronRequest(header, "s3cret"), String(header)).toBe(false);
    }
  });

  it("refuses everything when no secret is set", () => {
    expect(isCronRequest("Bearer ", undefined)).toBe(false);
    expect(isCronRequest("Bearer ", "")).toBe(false);
  });
});
