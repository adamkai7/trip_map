import { describe, expect, it } from "vitest";
import { directionsUrl } from "@/lib/places/directions";

describe("directionsUrl", () => {
  it("includes place id when present", () => {
    const url = directionsUrl({ lat: 48.8, lng: 2.3, googlePlaceId: "ChIJx" });
    expect(url).toContain("destination_place_id=ChIJx");
    expect(url).toContain("destination=48.8%2C2.3");
  });

  it("omits place id for custom pins", () => {
    const url = directionsUrl({ lat: 51.5, lng: -0.12, googlePlaceId: null });
    expect(url).not.toContain("destination_place_id");
  });
});