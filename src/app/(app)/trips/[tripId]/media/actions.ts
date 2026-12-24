"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, fail, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

const registerInput = z.object({
  tripId: z.uuid(),
  placeId: z.uuid(),
  byteSize: z.number().int().positive().max(2_097_152),
  width: z.number().int().positive().max(4000),
  height: z.number().int().positive().max(4000),
});

export async function registerPhoto(
  input: unknown,
): Promise<ActionResult<{ mediaId: string; storagePath: string; thumbPath: string }>> {
  const parsed = registerInput.safeParse(input);
  if (!parsed.success) return fail("Invalid photo details.");
  const { tripId, placeId, byteSize, width, height } = parsed.data;
  const mediaId = crypto.randomUUID();
  const storagePath = `${tripId}/${mediaId}.jpg`;
  const thumbPath = `${tripId}/thumb_${mediaId}.jpg`;
  const client = await createClient();
  const { error } = await client.from("media").insert({
    id: mediaId,
    trip_id: tripId,
    place_id: placeId,
    storage_path: storagePath,
    thumb_path: thumbPath,
    byte_size: byteSize,
    width,
    height,
  });
  if (error) return actionError(error, "Could not register the photo.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, mediaId, storagePath, thumbPath };
}

export async function deletePhoto(tripId: string, mediaId: string): Promise<ActionResult> {
  const client = await createClient();
  const { data, error } = await client
    .from("media")
    .select("storage_path, thumb_path")
    .eq("id", mediaId)
    .eq("trip_id", tripId)
    .maybeSingle();
  if (error || !data) return fail("Photo not found.");
  await client.storage.from("media").remove([data.storage_path, data.thumb_path]);
  const { error: del } = await client.from("media").delete().eq("id", mediaId).eq("trip_id", tripId);
  if (del) return actionError(del, "Could not delete the photo.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true };
}

export async function setTripCover(tripId: string, mediaId: string | null): Promise<ActionResult> {
  const client = await createClient();
  if (mediaId) {
    const { data } = await client
      .from("media")
      .select("id")
      .eq("id", mediaId)
      .eq("trip_id", tripId)
      .maybeSingle();
    if (!data) return fail("That photo is not on this trip.");
  }
  const { error } = await client.from("trips").update({ cover_media_id: mediaId }).eq("id", tripId);
  if (error) return actionError(error, "Could not set the cover.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true };
}

export async function updatePhotoCaption(
  tripId: string,
  mediaId: string,
  caption: string,
): Promise<ActionResult> {
  const trimmed = caption.trim().slice(0, 500);
  const client = await createClient();
  const { error } = await client
    .from("media")
    .update({ caption: trimmed })
    .eq("id", mediaId)
    .eq("trip_id", tripId);
  if (error) return actionError(error, "Could not save the caption.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true };
}