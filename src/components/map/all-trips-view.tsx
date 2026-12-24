"use client";

import { Compass } from "lucide-react";
import { useState, type ReactNode } from "react";
import { TripCard } from "@/components/trip-card";
import { TripShell } from "@/components/trip-shell";
import { EmptyState } from "@/components/ui/empty-state";
import type { PlacePin, TripSummary } from "@/lib/types";
import { getTripColors } from "./trip-colors";
import { TripLegend } from "./trip-legend";
import { TripMap } from "./trip-map";

/** Every accessible trip on one map, coloured by trip. */
export function AllTripsView({
  trips,
  pins,
  createAction,
  cardActions,
  basePath = "/trips",
}: {
  trips: TripSummary[];
  pins: PlacePin[];
  /** The "New trip" control. Leave out for people who cannot create trips. */
  createAction?: ReactNode;
  /** Controls for each card, keyed by trip id. */
  cardActions?: Record<string, ReactNode>;
  basePath?: string;
}) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const colors = getTripColors(trips);
  const counts = new Map<string, number>();
  for (const pin of pins) counts.set(pin.tripId, (counts.get(pin.tripId) ?? 0) + 1);
  // A trip can disappear while it is focused, for example when it is deleted.
  const focused = focusId && counts.has(focusId) ? focusId : null;

  return (
    <TripShell
      panelLabel="All trips"
      map={
        <TripMap
          trips={trips}
          pins={pins}
          focusTripId={focused}
          highlightTripId={hoverId && counts.has(hoverId) ? hoverId : null}
          tripBasePath={basePath}
        >
          <TripLegend
            trips={trips}
            colors={colors}
            counts={counts}
            value={focused}
            onChange={setFocusId}
          />
        </TripMap>
      }
      panel={
        <div className="flex flex-col gap-4 p-3 md:p-4">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <h1 className="text-2xl font-bold md:text-3xl">All trips</h1>
              <p className="text-sm text-muted-foreground">
                {trips.length} {trips.length === 1 ? "trip" : "trips"}
              </p>
            </div>
            {createAction}
          </div>
          {trips.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No trips yet"
              description={
                createAction
                  ? "Create your first trip to get started."
                  : "Trips that people share with you appear here."
              }
              className="rounded-4xl border border-dashed"
            />
          ) : (
            <ul className="grid gap-3 @xl:grid-cols-2">
              {trips.map((trip) => (
                <li key={trip.id}>
                  <TripCard
                    trip={trip}
                    color={colors.get(trip.id)!}
                    href={`${basePath}/${trip.id}`}
                    placeCount={counts.get(trip.id) ?? 0}
                    actions={cardActions?.[trip.id]}
                    onHighlightChange={(on) => setHoverId(on ? trip.id : null)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      }
    />
  );
}
