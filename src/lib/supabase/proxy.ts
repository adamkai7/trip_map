import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";

const OPEN_PATHS = [
  "/login",
  "/auth/",
  "/api/keepalive",
  "/terms",
  "/privacy",
  "/manifest.webmanifest",
  "/icons/",
];

/**
 * Refreshes the session and sends signed-out visitors to sign-in. This is a
 * convenience only: pages, actions and the database check access themselves.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname } = request.nextUrl;
  let signedIn = false;

  if (publicEnv.supabaseUrl && publicEnv.supabasePublishableKey) {
    const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    });
    // Nothing may run between creating the client and this call.
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims);
  }

  if (signedIn || OPEN_PATHS.some((path) => pathname === path || pathname.startsWith(path))) {
    return response;
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  if (pathname !== "/") url.searchParams.set("next", pathname);
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = response.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}
