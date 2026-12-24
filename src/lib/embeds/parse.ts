import type { ParsedEmbed } from "./types";

const SAFE_PROTOCOL = /^(https?:|mailto:)/i;

/** Hostile or unsupported links become plain link cards, never raw HTML. */
export function parseEmbedUrl(raw: string): ParsedEmbed | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes("<") || trimmed.includes(">")) return null;
  let url: URL;
  try {
    url = new URL(trimmed.startsWith("mailto:") ? trimmed : trimmed.replace(/^\/\//, "https://"));
  } catch {
    return null;
  }
  if (!SAFE_PROTOCOL.test(url.protocol)) return null;

  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const youTube = parseYouTube(url, host);
  if (youTube) return youTube;
  const instagram = parseInstagram(url, host);
  if (instagram) return instagram;
  const tiktok = parseTikTok(url, host);
  if (tiktok) return tiktok;

  if (url.protocol === "mailto:") {
    return { provider: "link", id: url.href, url: url.href, label: url.href };
  }
  if (url.protocol === "http:" || url.protocol === "https:") {
    return { provider: "link", id: url.href, url: url.href, label: url.hostname };
  }
  return null;
}

function parseYouTube(url: URL, host: string): ParsedEmbed | null {
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    if (!id) return null;
    return { provider: "youtube", id, url: `https://www.youtube.com/watch?v=${id}` };
  }
  if (host !== "youtube.com" && host !== "m.youtube.com" && host !== "youtube-nocookie.com") return null;
  if (url.pathname.startsWith("/shorts/")) {
    const id = url.pathname.split("/")[2];
    if (!id) return null;
    return { provider: "youtube", id, url: `https://www.youtube.com/shorts/${id}` };
  }
  const v = url.searchParams.get("v");
  if (v) return { provider: "youtube", id: v, url: `https://www.youtube.com/watch?v=${v}` };
  return null;
}

function parseInstagram(url: URL, host: string): ParsedEmbed | null {
  if (host !== "instagram.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "p" && parts[1]) {
    return { provider: "instagram", id: parts[1], url: `https://www.instagram.com/p/${parts[1]}/` };
  }
  if (parts[0] === "reel" && parts[1]) {
    return { provider: "instagram", id: parts[1], url: `https://www.instagram.com/reel/${parts[1]}/` };
  }
  return null;
}

function parseTikTok(url: URL, host: string): ParsedEmbed | null {
  if (host === "vm.tiktok.com" || host === "vt.tiktok.com") {
    return { provider: "link", id: url.href, url: url.href, label: "TikTok" };
  }
  if (host !== "tiktok.com" && !host.endsWith(".tiktok.com")) return null;
  const match = url.pathname.match(/\/video\/(\d+)/);
  if (match?.[1]) {
    return { provider: "tiktok", id: match[1], url: `https://www.tiktok.com/@_/video/${match[1]}` };
  }
  return null;
}

export function isAllowedLinkHref(href: string): boolean {
  try {
    const url = new URL(href, "https://example.com");
    return SAFE_PROTOCOL.test(url.protocol);
  } catch {
    return false;
  }
}