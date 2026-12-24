/** Google Maps directions link; custom pins omit place_id (SPEC M9). */
export function directionsUrl(options: {
  lat: number;
  lng: number;
  googlePlaceId?: string | null;
}): string {
  const params = new URLSearchParams({
    api: "1",
    destination: `${options.lat},${options.lng}`,
    travelmode: "transit",
  });
  if (options.googlePlaceId) params.set("destination_place_id", options.googlePlaceId);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}