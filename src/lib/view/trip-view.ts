import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { defaultMapView, mapViewSchema, type MapViewState } from "./types";

type Client = SupabaseClient<Database>;

export async function loadTripMapView(client: Client, tripId: string): Promise<MapViewState> {
  const { data, error } = await client
    .from("trip_views")
    .select("center_lat, center_lng, zoom, map_type")
    .eq("trip_id", tripId)
    .maybeSingle();
  if (error) throw new Error(`Could not load your map view: ${error.message}`);
  if (!data) return defaultMapView();

  return mapViewSchema.parse({
    centerLat: data.center_lat,
    centerLng: data.center_lng,
    zoom: data.zoom,
    mapType: data.map_type,
  });
}

export async function saveTripMapView(client: Client, tripId: string, view: MapViewState) {
  const parsed = mapViewSchema.parse(view);
  const { error } = await client.from("trip_views").upsert({
    trip_id: tripId,
    center_lat: parsed.centerLat,
    center_lng: parsed.centerLng,
    zoom: parsed.zoom,
    map_type: parsed.mapType,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Could not save your map view: ${error.message}`);
}