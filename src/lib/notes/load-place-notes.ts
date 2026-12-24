import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { noteDocumentSchema, type NoteSnapshot } from "./types";

type Client = SupabaseClient<Database>;

const empty: NoteSnapshot = { document: { type: "doc", content: [] }, version: 0 };

/** Loads note snapshots for each place id in one query. */
export async function loadPlaceNotesForTrip(client: Client, tripId: string) {
  const { data, error } = await client
    .from("places")
    .select("id, note_json, note_version")
    .eq("trip_id", tripId);
  if (error) throw new Error(`Could not load place notes: ${error.message}`);
  const out: Record<string, NoteSnapshot> = {};
  for (const row of data) {
    const doc = noteDocumentSchema.safeParse(row.note_json);
    out[row.id] = {
      document: doc.success ? doc.data : empty.document,
      version: row.note_version ?? 0,
    };
  }
  return out;
}