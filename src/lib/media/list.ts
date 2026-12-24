import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { MediaPhoto } from "./types";

type Client = SupabaseClient<Database>;

export async function listTripPhotos(client: Client, tripId: string): Promise<MediaPhoto[]> {
  const { data, error } = await client
    .from("media")
    .select("id, trip_id, place_id, caption, storage_path, thumb_path, width, height")
    .eq("trip_id", tripId)
    .order("created_at");
  if (error) throw new Error(`Could not load photos: ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    tripId: row.trip_id,
    placeId: row.place_id,
    caption: row.caption,
    storagePath: row.storage_path,
    thumbPath: row.thumb_path,
    width: row.width,
    height: row.height,
  }));
}

export async function signedThumbUrls(client: Client, photos: MediaPhoto[]) {
  const urls = new Map<string, string>();
  await Promise.all(
    photos.map(async (photo) => {
      const { data, error } = await client.storage
        .from("media")
        .createSignedUrl(photo.thumbPath, 3600);
      if (!error && data?.signedUrl) urls.set(photo.id, data.signedUrl);
    }),
  );
  return urls;
}