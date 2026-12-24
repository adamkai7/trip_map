import type { Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import type { Session } from "@supabase/supabase-js";
import { stack } from "../db/helpers";

/** Put a local Supabase session into the browser the same way @supabase/ssr does. */
export async function installSession(page: Page, session: Session) {
  const pending: { name: string; value: string; options: Record<string, unknown> }[] = [];

  const supabase = createServerClient(stack.API_URL, stack.PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => [],
      setAll(cookiesToSet) {
        for (const cookie of cookiesToSet) pending.push(cookie);
      },
    },
  });

  const { error } = await supabase.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (error) throw error;

  const sameSite = (raw: unknown): "Lax" | "Strict" | "None" => {
    if (raw === "strict" || raw === "Strict") return "Strict";
    if (raw === "none" || raw === "None") return "None";
    return "Lax";
  };

  await page.context().addCookies(
    pending.map(({ name, value, options }) => ({
      name,
      value,
      domain: "127.0.0.1",
      path: typeof options.path === "string" ? options.path : "/",
      httpOnly: Boolean(options.httpOnly),
      secure: false,
      sameSite: sameSite(options.sameSite),
      expires:
        typeof options.maxAge === "number"
          ? Math.floor(Date.now() / 1000) + options.maxAge
          : undefined,
    })),
  );
}

export async function sessionFrom(person: {
  client: { auth: { getSession: () => Promise<{ data: { session: Session | null } }> } };
}) {
  const { data } = await person.client.auth.getSession();
  if (!data.session) throw new Error("expected a session");
  return data.session;
}