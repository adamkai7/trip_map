import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";
import type { PlacePin, TripRole, TripStatus, TripSummary } from "./types";

type Client = SupabaseClient<Database>;
type TripRow = Database["public"]["Tables"]["trips"]["Row"];

export type TripMember = { email: string; role: TripRole };

const TRIP_COLUMNS = "id, name, status, start_date, end_date";

const toSummary = (row: Pick<TripRow, "id" | "name" | "status" | "start_date" | "end_date">): TripSummary => ({
  id: row.id,
  name: row.name,
  status: row.status as TripStatus,
  startDate: row.start_date,
  endDate: row.end_date,
});

/** Every trip the signed-in person can open: soonest first, undated last. */
export async function listTrips(client: Client): Promise<TripSummary[]> {
  const { data, error } = await client
    .from("trips")
    .select(TRIP_COLUMNS)
    .order("start_date", { ascending: true, nullsFirst: false })
    .order("name");
  if (error) throw new Error(`Could not load trips: ${error.message}`);
  return data.map(toSummary);
}

/** The trip and the caller's role on it, or null when it does not exist for them. */
export async function getTrip(client: Client, id: string) {
  const { data, error } = await client.from("trips").select(TRIP_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load the trip: ${error.message}`);
  if (!data) return null;
  const role = await client.rpc("my_trip_role", { p_trip: id });
  if (role.error) throw new Error(`Could not load your role: ${role.error.message}`);
  return { trip: toSummary(data), role: role.data as TripRole };
}

/** Pins for one trip, or for every trip the person can open. */
export async function listPins(client: Client, trip?: string): Promise<PlacePin[]> {
  let query = client
    .from("places")
    .select("id, trip_id, title, lat, lng, category, color, visited, google_place_id")
    .not("lat", "is", null)
    .not("lng", "is", null)
    .order("created_at");
  if (trip) query = query.eq("trip_id", trip);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load places: ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    tripId: row.trip_id,
    title: row.title,
    lat: row.lat as number,
    lng: row.lng as number,
    category: row.category as PlacePin["category"],
    color: row.color,
    visited: row.visited,
    googlePlaceId: row.google_place_id,
  }));
}

/** Owners and editors get everyone; viewers get only themselves. */
export async function listMembers(client: Client, trip: string): Promise<TripMember[]> {
  const { data, error } = await client
    .from("trip_members")
    .select("email, role")
    .eq("trip_id", trip)
    .order("created_at");
  if (error) throw new Error(`Could not load members: ${error.message}`);
  return data as TripMember[];
}

export async function myAccess(client: Client) {
  const { data, error } = await client.rpc("my_access");
  if (error) throw new Error(`Could not load your access: ${error.message}`);
  return { isSuper: Boolean(data[0]?.is_super), canCreateTrips: Boolean(data[0]?.can_create_trips) };
}
