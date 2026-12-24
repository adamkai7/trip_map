import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { TripRole } from "@/lib/types";

type Client = SupabaseClient<Database>;

/** Returns the caller's role on a trip, or null when they are not a member. */
export async function myRoleOnTrip(client: Client, tripId: string): Promise<TripRole | null> {
  const { data, error } = await client.rpc("my_trip_role", { p_trip: tripId });
  if (error) throw error;
  return (data as TripRole | null) ?? null;
}

export function canEditPlaces(role: TripRole | null): boolean {
  return role === "owner" || role === "editor";
}