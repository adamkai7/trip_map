const FALLBACK = "/trips";
const BASE = "https://trip-map.invalid";

/** A path on this site to return to after sign-in; anything else is ignored. */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return FALLBACK;
  // The URL parser treats backslashes and control characters the way browsers
  // do, so "/\evil.example" and "/\t/evil.example" are caught here.
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return FALLBACK;
  }
  if (url.origin !== BASE || url.pathname.startsWith("//")) return FALLBACK;
  return `${url.pathname}${url.search}`;
}
