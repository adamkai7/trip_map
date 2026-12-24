import { createClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";

export type AccessSettings = {
  superEmail: string;
  ownerEmails: string[];
};

const normalize = (email: string) => email.trim().toLowerCase();

/** Reads SUPER_ADMIN_EMAIL and the comma-separated ALLOWED_OWNER_EMAILS. Unset means nobody. */
export function accessSettings(env: Record<string, string | undefined>): AccessSettings {
  const owners = (env.ALLOWED_OWNER_EMAILS ?? "").split(",").map(normalize).filter(Boolean);
  return {
    superEmail: normalize(env.SUPER_ADMIN_EMAIL ?? ""),
    ownerEmails: [...new Set(owners)],
  };
}

/** Makes the database match the server's settings, including removals. */
export async function syncAccessLists(url: string, secretKey: string, settings: AccessSettings) {
  const admin = createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await admin.rpc("set_access_lists", {
    p_super: settings.superEmail,
    p_owners: settings.ownerEmails,
  });
  if (error) throw new Error(`Could not apply the access settings: ${error.message}`);
}

/**
 * Applies the settings when the server has a secret key. Previews and local
 * runs without one leave the database alone. A failure is logged and never
 * blocks the request: the lists only ever change on the next successful run.
 */
export async function syncAccessListsFromEnv(env: Record<string, string | undefined> = process.env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) return;
  try {
    await syncAccessLists(url, secretKey, accessSettings(env));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
  }
}
