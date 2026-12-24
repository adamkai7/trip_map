import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import pg from "pg";

function localStack() {
  const output = execFileSync("npx", ["supabase", "status", "-o", "env"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const values = Object.fromEntries(
    [...output.matchAll(/^([A-Z_]+)="(.*)"$/gm)].map((match) => [match[1], match[2]]),
  );
  for (const key of ["API_URL", "PUBLISHABLE_KEY", "SECRET_KEY", "DB_URL"]) {
    if (!values[key]) throw new Error(`supabase status did not report ${key}; is the local stack running?`);
  }
  // These tests create and delete accounts and drop tables.
  if (!/\/\/(127\.0\.0\.1|localhost)[:/]/.test(values.API_URL) || !/@(127\.0\.0\.1|localhost):/.test(values.DB_URL)) {
    throw new Error("Database tests only run against a local Supabase stack");
  }
  return values as { API_URL: string; PUBLISHABLE_KEY: string; SECRET_KEY: string; DB_URL: string };
}

export const stack = localStack();

const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };

/** The server's secret-key client. */
export const admin = createClient(stack.API_URL, stack.SECRET_KEY, clientOptions);

/** A signed-out browser. */
export function anonClient(): SupabaseClient {
  return createClient(stack.API_URL, stack.PUBLISHABLE_KEY, clientOptions);
}

/** A direct connection, to set things up and to check what really changed. */
export async function connect() {
  const client = new pg.Client({ connectionString: stack.DB_URL });
  await client.connect();
  return client;
}

export async function resetData(db: pg.Client) {
  await db.query("delete from public.trips");
  await db.query("delete from auth.users");
  await setAccessLists("", []);
}

export async function setAccessLists(superEmail: string, owners: string[]) {
  const { error } = await admin.rpc("set_access_lists", { p_super: superEmail, p_owners: owners });
  if (error) throw error;
}

export type Person = { id: string; email: string; client: SupabaseClient };

type Identity = "google" | "google-unverified" | "none";

/**
 * Creates a real Auth user and signs them in with their own token. Google cannot
 * be driven from a test, so the Google identity is written directly.
 */
export async function signUp(
  db: pg.Client,
  email: string,
  options: { identity?: Identity; metadata?: Record<string, unknown> } = {},
): Promise<Person> {
  const password = `Pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: options.metadata,
  });
  if (error) throw error;
  const id = data.user.id;

  const identity = options.identity ?? "google";
  if (identity !== "none") {
    const sub = randomUUID();
    await db.query(
      `insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
       values ($1, $2, $3, 'google', now(), now(), now())`,
      [sub, id, { sub, email, email_verified: identity === "google" }],
    );
  }

  const client = createClient(stack.API_URL, stack.PUBLISHABLE_KEY, clientOptions);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return { id, email: email.toLowerCase(), client };
}

export async function createTrip(person: Person, name: string) {
  const { data, error } = await person.client.from("trips").insert({ name }).select().single();
  if (error) throw error;
  return data as { id: string; name: string; owner_id: string; status: string };
}

export async function invite(owner: Person, tripId: string, email: string, role: "editor" | "viewer") {
  const { error } = await owner.client.from("trip_members").insert({ trip_id: tripId, email, role });
  if (error) throw error;
}

export async function addPlace(person: Person, tripId: string, title: string) {
  const { data, error } = await person.client
    .from("places")
    .insert({ trip_id: tripId, title, lat: 51.5, lng: -0.12 })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function rows(db: pg.Client, sql: string, params: unknown[] = []) {
  return (await db.query(sql, params)).rows;
}

/** Postgres "insufficient privilege", raised by grants and by failed policy checks. */
export const DENIED = "42501";

/**
 * A blocked update or delete succeeds with zero rows, so tests also re-read the
 * row over the direct connection.
 */
export async function expectNoRows(request: PromiseLike<{ data: unknown; error: { code: string } | null }>) {
  const { data, error } = await request;
  if (error && error.code !== DENIED) throw error;
  if (!error && Array.isArray(data) && data.length > 0) {
    throw new Error(`Expected nothing, got ${JSON.stringify(data)}`);
  }
}
