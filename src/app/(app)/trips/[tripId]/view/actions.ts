"use server";

import { actionError, fail, type ActionResult } from "@/lib/action-result";
import { mapViewSchema, type MapViewState } from "@/lib/view/types";
import { saveTripMapView } from "@/lib/view/trip-view";
import { createClient } from "@/lib/supabase/server";

export async function persistTripMapView(
  tripId: string,
  view: MapViewState,
): Promise<ActionResult> {
  if (!mapViewSchema.safeParse(view).success) return fail("Invalid map view.");
  const client = await createClient();
  try {
    await saveTripMapView(client, tripId, view);
    return { ok: true };
  } catch (error) {
    return actionError(
      { message: error instanceof Error ? error.message : "save failed" },
      "Could not save your map view.",
    );
  }
}