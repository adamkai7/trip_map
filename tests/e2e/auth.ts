import type { Page } from "@playwright/test";
import type { Session } from "@supabase/supabase-js";

const AUTH_COOKIE = "sb-trip_map-auth-token";

/** Put a local Supabase session into the browser so the app proxy sees a signed-in user. */
export async function installSession(page: Page, session: Session) {
  await page.context().addCookies([
    {
      name: AUTH_COOKIE,
      value: JSON.stringify(session),
      domain: "127.0.0.1",
      path: "/",
      httpOnly: false,
      secure: false,
      sameSite: "Lax",
    },
  ]);
}

export async function sessionFrom(person: {
  client: { auth: { getSession: () => Promise<{ data: { session: Session | null } }> } };
}) {
  const { data } = await person.client.auth.getSession();
  if (!data.session) throw new Error("expected a session");
  return data.session;
}