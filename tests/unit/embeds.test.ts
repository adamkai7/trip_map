import { describe, expect, it } from "vitest";
import { isAllowedLinkHref, parseEmbedUrl } from "@/lib/embeds/parse";

describe("parseEmbedUrl", () => {
  it("parses YouTube watch, short and shorts links", () => {
    expect(parseEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.provider).toBe("youtube");
    expect(parseEmbedUrl("https://youtu.be/dQw4w9WgXcQ")?.id).toBe("dQw4w9WgXcQ");
    expect(parseEmbedUrl("https://youtube.com/shorts/abc123XYZ")?.provider).toBe("youtube");
  });

  it("parses Instagram posts and reels", () => {
    expect(parseEmbedUrl("https://www.instagram.com/p/AbCdEf/")?.provider).toBe("instagram");
    expect(parseEmbedUrl("https://instagram.com/reel/ZyxWvu/")?.provider).toBe("instagram");
  });

  it("parses TikTok video ids", () => {
    expect(parseEmbedUrl("https://www.tiktok.com/@user/video/7123456789012345678")?.provider).toBe(
      "tiktok",
    );
  });

  it("rejects javascript and pasted HTML", () => {
    expect(parseEmbedUrl("javascript:alert(1)")).toBeNull();
    expect(parseEmbedUrl('<iframe src="evil">')).toBeNull();
  });

  it("allows safe https links as link cards", () => {
    expect(parseEmbedUrl("https://example.com/path")?.provider).toBe("link");
    expect(isAllowedLinkHref("mailto:you@example.com")).toBe(true);
    expect(isAllowedLinkHref("javascript:x")).toBe(false);
  });
});