import { serverEnv } from "@/lib/env.server";

const PLACES_BASE =
  process.env.GOOGLE_PLACES_UPSTREAM_URL ?? "https://places.googleapis.com/v1";

export type AutocompleteSuggestion = {
  placeId: string;
  /** Shown in the list only; never saved (Google ToS). */
  label: string;
};

/** Calls Places autocomplete (New). Uses server key only. */
export async function autocompletePlaces(options: {
  input: string;
  sessionToken: string;
  biasLat?: number;
  biasLng?: number;
}): Promise<AutocompleteSuggestion[]> {
  if (!serverEnv.googlePlacesServerKey) return mockAutocomplete(options.input);

  const body: Record<string, unknown> = {
    input: options.input,
    sessionToken: options.sessionToken,
  };
  if (options.biasLat != null && options.biasLng != null) {
    body.locationBias = {
      circle: { center: { latitude: options.biasLat, longitude: options.biasLng }, radius: 50_000 },
    };
  }

  const response = await fetch(`${PLACES_BASE}/places:autocomplete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": serverEnv.googlePlacesServerKey,
    },
    body: JSON.stringify(body),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error("Places API key was refused");
  }
  if (!response.ok) {
    throw new Error(`Places autocomplete failed (${response.status})`);
  }

  const json = (await response.json()) as {
    suggestions?: Array<{
      placePrediction?: { placeId?: string; text?: { text?: string } };
    }>;
  };

  return (json.suggestions ?? [])
    .map((item) => {
      const placeId = item.placePrediction?.placeId;
      const label = item.placePrediction?.text?.text;
      if (!placeId || !label) return null;
      return { placeId, label };
    })
    .filter((row): row is AutocompleteSuggestion => Boolean(row));
}

export type PlaceLocation = { lat: number; lng: number };

/** Location Essentials only — no business name or photos. */
export async function fetchPlaceLocation(placeId: string): Promise<PlaceLocation> {
  if (!serverEnv.googlePlacesServerKey) return mockLocation(placeId);

  const response = await fetch(`${PLACES_BASE}/places/${encodeURIComponent(placeId)}`, {
    headers: {
      "X-Goog-Api-Key": serverEnv.googlePlacesServerKey,
      "X-Goog-FieldMask": "location",
    },
  });

  if (response.status === 404) throw new Error("Place not found");
  if (!response.ok) throw new Error(`Places location failed (${response.status})`);

  const json = (await response.json()) as { location?: { latitude?: number; longitude?: number } };
  const lat = json.location?.latitude;
  const lng = json.location?.longitude;
  if (lat == null || lng == null) throw new Error("Place has no location");
  return { lat, lng };
}

function mockAutocomplete(input: string): AutocompleteSuggestion[] {
  if (input.trim().length < 2) return [];
  return [
    { placeId: "mock-british-museum", label: `${input} — British Museum (mock)` },
    { placeId: "mock-louvre", label: `${input} — Louvre (mock)` },
  ];
}

function mockLocation(placeId: string): PlaceLocation {
  if (placeId.includes("louvre")) return { lat: 48.8606, lng: 2.3376 };
  return { lat: 51.5194, lng: -0.127 };
}