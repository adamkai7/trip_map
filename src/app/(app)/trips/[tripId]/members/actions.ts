"use server";

import { revalidatePath } from "next/cache";
import { actionError, fail, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { inviteInput, tripId, type InviteInput } from "@/lib/trip-input";

const NOT_ALLOWED = "You don't have permission to do that.";

async function signedInClient() {
  await requireUser();
  return createClient();
}

export async function inviteMember(trip: string, input: InviteInput): Promise<ActionResult> {
  const parsed = inviteInput.safeParse(input);
  if (!tripId.safeParse(trip).success) return fail(NOT_ALLOWED);
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const client = await signedInClient();
  const { error } = await client.from("trip_members").insert({ trip_id: trip, ...parsed.data });
  if (error?.code === "23505") return fail("That person is already on this trip.");
  if (error) return actionError(error, "The invitation could not be saved.");
  revalidatePath(`/trips/${trip}`);
  return { ok: true };
}

export async function changeRole(trip: string, input: InviteInput): Promise<ActionResult> {
  const parsed = inviteInput.safeParse(input);
  if (!tripId.safeParse(trip).success || !parsed.success) return fail(NOT_ALLOWED);

  const client = await signedInClient();
  const { data, error } = await client
    .from("trip_members")
    .update({ role: parsed.data.role })
    .eq("trip_id", trip)
    .eq("email", parsed.data.email)
    .select("email");
  if (error) return actionError(error, "The role could not be changed.");
  if (data.length === 0) return fail(NOT_ALLOWED);
  revalidatePath(`/trips/${trip}`);
  return { ok: true };
}

export async function removeMember(trip: string, email: string): Promise<ActionResult> {
  if (!tripId.safeParse(trip).success) return fail(NOT_ALLOWED);
  const client = await signedInClient();
  const { data, error } = await client
    .from("trip_members")
    .delete()
    .eq("trip_id", trip)
    .eq("email", email)
    .select("email");
  if (error) return actionError(error, "That person could not be removed.");
  if (data.length === 0) return fail(NOT_ALLOWED);
  revalidatePath(`/trips/${trip}`);
  return { ok: true };
}
