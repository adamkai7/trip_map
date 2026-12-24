import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { noteDocumentSchema, type NoteSnapshot } from "./types";

type Client = SupabaseClient<Database>;

const empty: NoteSnapshot = { document: { type: "doc", content: [] }, version: 0 };

export async function loadTripNote(client: Client, tripId: string): Promise<NoteSnapshot> {
  const { data, error } = await client
    .from("trips")
    .select("note_json, note_version")
    .eq("id", tripId)
    .maybeSingle();
  if (error || !data) return empty;
  const doc = noteDocumentSchema.safeParse(data.note_json);
  return {
    document: doc.success ? doc.data : empty.document,
    version: data.note_version ?? 0,
  };
}

export async function loadPlaceNote(
  client: Client,
  tripId: string,
  placeId: string,
): Promise<NoteSnapshot> {
  const { data, error } = await client
    .from("places")
    .select("note_json, note_version")
    .eq("id", placeId)
    .eq("trip_id", tripId)
    .maybeSingle();
  if (error || !data) return empty;
  const doc = noteDocumentSchema.safeParse(data.note_json);
  return {
    document: doc.success ? doc.data : empty.document,
    version: data.note_version ?? 0,
  };
}