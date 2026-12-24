"use client";

import type { ReactNode } from "react";
import { TripPanel } from "@/components/trip-panel";
import { TripShell } from "@/components/trip-shell";
import type { PlacePin, TripRole, TripSummary } from "@/lib/types";
import { getTripColors } from "./trip-colors";
import { TransitOverlayNote } from "@/components/transit/transit-overlay-note";
import { TripMap } from "./trip-map";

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
  children,
}: {
  trip: TripSummary;
  /** Every accessible trip, so this one keeps the colour it has elsewhere. */
  trips: TripSummary[];
  role: TripRole;
  pins: PlacePin[];
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const all = trips.some((other) => other.id === trip.id) ? trips : [...trips, trip];
  const tripPins = pins.filter((pin) => pin.tripId === trip.id);

  return (
    <TripShell
      panelLabel={trip.name}
      map={
        <TripMap trips={all} pins={tripPins}>
          <TransitOverlayNote />
        </TripMap>
      }
      panel={
        <TripPanel
          trip={trip}
          role={role}
          color={getTripColors(all).get(trip.id)!}
          pins={tripPins}
          actions={actions}
        >
          {children}
        </TripPanel>
      }
    />
  );
}
