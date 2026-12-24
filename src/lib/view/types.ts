import { z } from "zod";

export const MAP_TYPES = ["hybrid", "roadmap", "satellite"] as const;
export type MapType = (typeof MAP_TYPES)[number];

export const mapViewSchema = z.object({
  centerLat: z.number().min(-90).max(90).nullable(),
  centerLng: z.number().min(-180).max(180).nullable(),
  zoom: z.number().min(1).max(21).nullable(),
  mapType: z.enum(MAP_TYPES),
});

export type MapViewState = z.infer<typeof mapViewSchema>;

export const defaultMapView = (): MapViewState => ({
  centerLat: null,
  centerLng: null,
  zoom: null,
  mapType: "hybrid",
});