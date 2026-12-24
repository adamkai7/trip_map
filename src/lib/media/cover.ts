import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;

export async function loadCoverMediaId(client: Client, tripId: string) {
  const { data, error } = await client
    .from("trips")
    .select("cover_media_id")
    .eq("id", tripId)
    .maybeSingle();
  if (error) throw new Error(`Could not load cover: ${error.message}`);
  return data?.cover_media_id ?? null;
}

export async function signedCoverUrl(client: Client, tripId: string, coverMediaId: string | null) {
  if (!coverMediaId) return null;
  const { data, error } = await client
    .from("media")
    .select("thumb_path")
    .eq("id", coverMediaId)
    .eq("trip_id", tripId)
    .maybeSingle();
  if (error || !data) return null;
  const signed = await client.storage.from("media").createSignedUrl(data.thumb_path, 3600);
  return signed.data?.signedUrl ?? null;
}