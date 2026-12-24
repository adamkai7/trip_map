"use client";

import type { ReactNode } from "react";
import { PlaceSearch } from "@/components/places/place-search";
import { TripPanel } from "@/components/trip-panel";
import { TripShell } from "@/components/trip-shell";
import { TransitOverlayNote } from "@/components/transit/transit-overlay-note";
import type { MediaPhoto } from "@/lib/media/types";
import type { NoteSnapshot } from "@/lib/notes/types";
import type { PlacePin, TripRole, TripSummary } from "@/lib/types";
import type { MapViewState } from "@/lib/view/types";
import { getTripColors } from "./trip-colors";
import { TripMapView } from "./trip-map-view";

/**
 * One trip: its map and details. Render only after the server has confirmed the
 * person is a member, so the map never loads for anyone else.
 */
export function TripView({
  trip,
  trips,
  role,
  pins,
  actions,
  mapView,
  tripNote,
  placeNotes,
  photos,
  photoThumbUrls,
  coverMediaId,
  coverImageUrl,
  children,
}: {
  trip: TripSummary;
  trips: TripSummary[];
  role: TripRole;
  pins: PlacePin[];
  actions?: ReactNode;
  mapView: MapViewState;
  tripNote: NoteSnapshot;
  placeNotes: Record<string, NoteSnapshot>;
  photos: MediaPhoto[];
  photoThumbUrls: Record<string, string>;
  coverMediaId: string | null;
  coverImageUrl: string | null;
  children?: ReactNode;
}) {
  const all = trips.some((other) => other.id === trip.id) ? trips : [...trips, trip];
  const tripPins = pins.filter((pin) => pin.tripId === trip.id);
  const canEdit = role === "owner" || role === "editor";

  return (
    <TripShell
      panelLabel={trip.name}
      map={
        <TripMapView tripId={trip.id} initialView={mapView} trips={all} pins={tripPins}>
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex w-[calc(100%-1.5rem)] justify-center">
            <div className="pointer-events-auto w-full max-w-md">
              {canEdit && <PlaceSearch tripId={trip.id} />}
            </div>
          </div>
          <TransitOverlayNote />
        </TripMapView>
      }
      panel={
        <TripPanel
          trip={trip}
          role={role}
          color={getTripColors(all).get(trip.id)!}
          coverImageUrl={coverImageUrl}
          pins={tripPins}
          tripNote={tripNote}
          placeNotes={placeNotes}
          photos={photos}
          photoThumbUrls={photoThumbUrls}
          coverMediaId={coverMediaId}
          actions={actions}
        >
          {children}
        </TripPanel>
      }
    />
  );
}