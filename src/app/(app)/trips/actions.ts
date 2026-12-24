"use server";

import { revalidatePath } from "next/cache";
import { actionError, fail, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { copyName, tripId, tripInput, type TripInput } from "@/lib/trip-input";

const NOT_ALLOWED = "You don't have permission to do that.";

// Every action acts as the signed-in person, so row-level security decides.
async function signedInClient() {
  await requireUser();
  return createClient();
}

export async function createTrip(input: TripInput): Promise<ActionResult<{ id: string }>> {
  const parsed = tripInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { name, status, startDate, endDate } = parsed.data;

  const client = await signedInClient();
  const { data, error } = await client
    .from("trips")
    .insert({ name, status, start_date: startDate, end_date: endDate })
    .select("id")
    .single();
  if (error) return actionError(error, "The trip could not be created.");
  revalidatePath("/trips", "layout");
  return { ok: true, id: data.id };
}

export async function updateTrip(id: string, input: TripInput): Promise<ActionResult> {
  const parsed = tripInput.safeParse(input);
  if (!tripId.safeParse(id).success) return fail(NOT_ALLOWED);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { name, status, startDate, endDate } = parsed.data;

  const client = await signedInClient();
  const { data, error } = await client
    .from("trips")
    .update({ name, status, start_date: startDate, end_date: endDate })
    .eq("id", id)
    .select("id");
  if (error) return actionError(error, "The trip could not be saved.");
  if (data.length === 0) return fail(NOT_ALLOWED);
  revalidatePath("/trips", "layout");
  return { ok: true };
}

export async function duplicateTrip(id: string): Promise<ActionResult<{ id: string }>> {
  if (!tripId.safeParse(id).success) return fail(NOT_ALLOWED);
  const client = await signedInClient();
  const source = await client.from("trips").select("name").eq("id", id).maybeSingle();
  if (!source.data) return fail(NOT_ALLOWED);

  const { data, error } = await client.rpc("duplicate_trip", { p_trip: id, p_name: copyName(source.data.name) });
  if (error) return actionError(error, "The trip could not be duplicated.");
  revalidatePath("/trips", "layout");
  return { ok: true, id: data };
}

export async function deleteTrip(id: string): Promise<ActionResult> {
  if (!tripId.safeParse(id).success) return fail(NOT_ALLOWED);
  const client = await signedInClient();
  const { data, error } = await client.from("trips").delete().eq("id", id).select("id");
  if (error) return actionError(error, "The trip could not be deleted.");
  if (data.length === 0) return fail(NOT_ALLOWED);
  revalidatePath("/trips", "layout");
  return { ok: true };
}
