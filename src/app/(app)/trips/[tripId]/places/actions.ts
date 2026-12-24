"use server";

import { revalidatePath } from "next/cache";
import { actionError, fail, type ActionResult } from "@/lib/action-result";
import { CATEGORY_COLORS, customPlaceInput, placePatchInput } from "@/lib/places/types";
import { createClient } from "@/lib/supabase/server";

export async function createCustomPlace(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = customPlaceInput.safeParse(input);
  if (!parsed.success) return fail("Check the place details and try again.");
  const { tripId, title, lat, lng, category } = parsed.data;
  const client = await createClient();
  const { data, error } = await client
    .from("places")
    .insert({
      trip_id: tripId,
      title,
      lat,
      lng,
      category,
      color: CATEGORY_COLORS[category],
    })
    .select("id")
    .single();
  if (error) return actionError(error, "The place could not be added.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, id: data.id };
}

export async function updatePlace(input: unknown): Promise<ActionResult> {
  const parsed = placePatchInput.safeParse(input);
  if (!parsed.success) return fail("Could not save that change.");
  const { placeId, tripId, ...patch } = parsed.data;
  const client = await createClient();
  const { error } = await client.from("places").update(patch).eq("id", placeId).eq("trip_id", tripId);
  if (error) return actionError(error, "The place could not be saved.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true };
}

export async function deletePlace(tripId: string, placeId: string): Promise<ActionResult> {
  const client = await createClient();
  const { error } = await client.from("places").delete().eq("id", placeId).eq("trip_id", tripId);
  if (error) return actionError(error, "The place could not be removed.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true };
}