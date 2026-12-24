import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";

// The Data API returns at most this many rows per request.
const PAGE = 1000;

type Table = keyof Database["public"]["Tables"];

const ORDER: Record<Table, string[]> = {
  trips: ["id"],
  trip_members: ["trip_id", "email"],
  places: ["id"],
  trip_views: ["trip_id", "user_id"],
  media: ["id"],
};

async function readAll(client: SupabaseClient<Database>, table: Table, page: number) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += page) {
    let query = client.from(table).select("*");
    for (const column of ORDER[table]) query = query.order(column);
    const { data, error } = await query.range(from, from + page - 1);
    if (error) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < page) return rows;
  }
}

/** Everything the caller is allowed to read; for the super user, that is all of it. */
export async function exportData(client: SupabaseClient<Database>, page = PAGE) {
  return {
    exportedAt: new Date().toISOString(),
    trips: await readAll(client, "trips", page),
    tripMembers: await readAll(client, "trip_members", page),
    places: await readAll(client, "places", page),
    tripViews: await readAll(client, "trip_views", page),
    media: await readAll(client, "media", page),
  };
}
