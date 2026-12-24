import type { PlaceCategory } from "@/lib/places/types";

export const TRIP_STATUSES = ["dreaming", "planning", "booked"] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];

/** What the signed-in person is on a trip. */
export type TripRole = "owner" | "editor" | "viewer";

export type TripSummary = {
  id: string;
  name: string;
  status: TripStatus;
  startDate: string | null;
  endDate: string | null;
};

export type PlacePin = {
  id: string;
  tripId: string;
  title: string;
  lat: number;
  lng: number;
  category: PlaceCategory;
  color: string;
  visited: boolean;
  googlePlaceId: string | null;
};