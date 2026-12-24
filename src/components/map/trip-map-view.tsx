"use client";

import { useCallback, useState } from "react";
import { persistTripMapView } from "@/app/(app)/trips/[tripId]/view/actions";
import type { MapViewState } from "@/lib/view/types";
import { TripMap, type TripMapProps } from "./trip-map";

export function TripMapView({
  tripId,
  initialView,
  ...props
}: Omit<TripMapProps, "mapView" | "onMapViewChange"> & {
  tripId: string;
  initialView: MapViewState;
}) {
  const [mapView, setMapView] = useState(initialView);

  const onMapViewChange = useCallback(
    (view: MapViewState) => {
      setMapView(view);
      void persistTripMapView(tripId, view);
    },
    [tripId],
  );

  return <TripMap {...props} mapView={mapView} onMapViewChange={onMapViewChange} />;
}