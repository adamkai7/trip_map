"use server";

import { revalidatePath } from "next/cache";
import { actionError, fail, type ActionResult } from "@/lib/action-result";
import { fetchPlaceLocation } from "@/lib/places/google";
import { canEditPlaces, myRoleOnTrip } from "@/lib/places/trip-role";
import {
  CATEGORY_COLORS,
  customPlaceInput,
  googlePlaceInput,
  placePatchInput,
} from "@/lib/places/types";
import { createClient } from "@/lib/supabase/server";

export async function saveGooglePlace(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = googlePlaceInput.safeParse(input);
  if (!parsed.success) return fail("Check the place details and try again.");
  const client = await createClient();
  const role = await myRoleOnTrip(client, parsed.data.tripId);
  if (!canEditPlaces(role)) return fail("You don't have permission to do that.");

  let location;
  try {
    location = await fetchPlaceLocation(parsed.data.googlePlaceId);
  } catch {
    return fail("Could not read that place's location.");
  }

  const { tripId, title, googlePlaceId, category } = parsed.data;
  const { data, error } = await client
    .from("places")
    .insert({
      trip_id: tripId,
      title,
      lat: location.lat,
      lng: location.lng,
      google_place_id: googlePlaceId,
      category,
      color: CATEGORY_COLORS[category],
    })
    .select("id")
    .single();
  if (error) return actionError(error, "The place could not be saved.");
  revalidatePath(`/trips/${tripId}`);
  return { ok: true, id: data.id };
}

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