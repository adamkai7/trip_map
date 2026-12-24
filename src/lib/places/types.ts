import { z } from "zod";

export const PLACE_CATEGORIES = ["sight", "food", "stay", "station", "other"] as const;
export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];

export const placeCategorySchema = z.enum(PLACE_CATEGORIES);

export const CATEGORY_COLORS: Record<PlaceCategory, string> = {
  sight: "#6366f1",
  food: "#f59e0b",
  stay: "#10b981",
  station: "#0ea5e9",
  other: "#64748b",
};

export const customPlaceInput = z.object({
  tripId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  category: placeCategorySchema.default("other"),
});

export const googlePlaceInput = z.object({
  tripId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  googlePlaceId: z.string().min(1).max(200),
  category: placeCategorySchema.default("sight"),
});

export const placePatchInput = z.object({
  placeId: z.uuid(),
  tripId: z.uuid(),
  title: z.string().trim().min(1).max(200).optional(),
  category: placeCategorySchema.optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  visited: z.boolean().optional(),
});