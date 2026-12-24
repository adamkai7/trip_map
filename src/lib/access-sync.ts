import { createClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";

export type AccessSettings = {
  superEmail: string;
  ownerEmails: string[];
};

export type AccessSyncState = {
  status: "ok" | "skipped" | "error";
  message?: string;
  syncedAt?: string;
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
 * Applies Vercel env to the database when a secret key is set. Missing URL is skipped.
 * Missing secret with super/owner env is an error (settings cannot take effect).
 * RPC failures are never swallowed.
 */
export async function syncAccessListsFromEnv(
  env: Record<string, string | undefined> = process.env,
): Promise<AccessSyncState> {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = env.SUPABASE_SECRET_KEY;
  const settings = accessSettings(env);
  const needsSecret =
    Boolean(settings.superEmail) || settings.ownerEmails.length > 0 || Boolean(secretKey);

  if (!url) {
    return { status: "skipped", message: "NEXT_PUBLIC_SUPABASE_URL is not set." };
  }

  if (!secretKey) {
    if (needsSecret && (settings.superEmail || settings.ownerEmails.length > 0)) {
      const message =
        "SUPABASE_SECRET_KEY is missing, so super-user and owner allowlists cannot be applied to the database.";
      console.error(`[access-sync] ${message}`);
      return { status: "error", message };
    }
    return { status: "skipped", message: "No secret key; access lists were not changed." };
  }

  try {
    await syncAccessLists(url, secretKey, settings);
    const syncedAt = new Date().toISOString();
    return { status: "ok", syncedAt };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[access-sync] ${message}`);
    return { status: "error", message };
  }
}