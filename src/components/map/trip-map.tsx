/// <reference types="google.maps" />
"use client";

import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  Map as GoogleMap,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";
import { ArrowRight, MapPin, Minus, Plus, Scan, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMounted } from "@/components/ui/use-client";
import { publicEnv } from "@/lib/env";
import type { PlacePin, TripSummary } from "@/lib/types";
import { MapPlaceholder } from "./map-placeholder";
import { getTripColors } from "./trip-colors";

export type TripMapProps = {
  /** Every trip the person can see; names and colours come from here. */
  trips: TripSummary[];
  pins: PlacePin[];
  /** Fits the camera to this trip's pins and fades the rest. */
  focusTripId?: string | null;
  /** Emphasises this trip's pins without moving the camera. */
  highlightTripId?: string | null;
  /** When set, a selected pin links to `${tripBasePath}/${tripId}`. */
  tripBasePath?: string;
  /** Overlays drawn above the map once it can load, such as a legend. */
  children?: ReactNode;
  apiKey?: string;
  mapId?: string;
};

const HOME = { center: { lat: 50, lng: 10 }, zoom: 4 };
const SINGLE_PLACE_ZOOM = 14;
const FIT_PADDING = { top: 96, right: 72, bottom: 64, left: 48 };

type Point = [lat: number, lng: number];

function fitTo(map: google.maps.Map, points: Point[]) {
  if (points.length === 0) {
    map.moveCamera(HOME);
    return;
  }
  const lats = points.map(([lat]) => lat);
  const lngs = points.map(([, lng]) => lng);
  const bounds = {
    south: Math.min(...lats),
    north: Math.max(...lats),
    west: Math.min(...lngs),
    east: Math.max(...lngs),
  };
  // fitBounds would zoom to street furniture for one place or a tight cluster.
  if (bounds.north - bounds.south < 0.005 && bounds.east - bounds.west < 0.005) {
    map.moveCamera({ center: { lat: points[0][0], lng: points[0][1] }, zoom: SINGLE_PLACE_ZOOM });
    return;
  }
  map.fitBounds(bounds, FIT_PADDING);
}

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

// Google reports a refused key only through this global, and only once per page.
let keyRefused = false;
const refusalListeners = new Set<() => void>();

function watchKeyRefusal(onChange: () => void) {
  window.gm_authFailure = () => {
    keyRefused = true;
    refusalListeners.forEach((listener) => listener());
  };
  refusalListeners.add(onChange);
  return () => {
    refusalListeners.delete(onChange);
  };
}

export function TripMap({
  apiKey = publicEnv.googleMapsApiKey,
  mapId = publicEnv.googleMapId,
  ...props
}: TripMapProps) {
  const [scriptFailed, setScriptFailed] = useState(false);
  const refused = useSyncExternalStore(
    watchKeyRefusal,
    () => keyRefused,
    () => false,
  );
  const missing = [
    !apiKey && "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY",
    !mapId && "NEXT_PUBLIC_GOOGLE_MAP_ID",
  ].filter((name): name is string => Boolean(name));

  return (
    <section aria-label="Map" className="relative isolate size-full overflow-hidden bg-muted">
      {missing.length > 0 ? (
        <MapPlaceholder title="Map not set up">
          <p>Your trips still work. To show the map, set:</p>
          <ul className="mt-2 space-y-1">
            {missing.map((name) => (
              <li key={name}>
                <code className="rounded-sm bg-muted px-1.5 py-0.5 text-xs break-all text-foreground">
                  {name}
                </code>
              </li>
            ))}
          </ul>
        </MapPlaceholder>
      ) : scriptFailed || refused ? (
        <LoadFailed />
      ) : (
        <APIProvider apiKey={apiKey} onError={() => setScriptFailed(true)}>
          <MapCanvas {...props} mapId={mapId} />
        </APIProvider>
      )}
    </section>
  );
}

function LoadFailed() {
  return (
    <MapPlaceholder title="The map could not load" icon={TriangleAlert}>
      <p>Check your connection and reload. If it keeps happening, the Google Maps key may be
        refused for this address.</p>
    </MapPlaceholder>
  );
}

function MapCanvas({
  trips,
  pins,
  focusTripId,
  highlightTripId,
  tripBasePath,
  children,
  mapId,
}: Omit<TripMapProps, "apiKey" | "mapId"> & { mapId: string }) {
  const status = useApiLoadingStatus();
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  const instanceId = useId();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const returnFocus = useRef<Element | null>(null);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return <LoadFailed />;
  }
  // The colour scheme is fixed when a map is created, so wait for the theme.
  if (!mounted) return <Skeleton className="size-full rounded-none" />;

  const colorScheme = resolvedTheme === "dark" ? "DARK" : "LIGHT";
  const colors = getTripColors(trips);
  const names = new Map(trips.map((trip) => [trip.id, trip.name]));
  const fitPins = focusTripId ? pins.filter((pin) => pin.tripId === focusTripId) : pins;
  const points = fitPins.map((pin): Point => [pin.lat, pin.lng]).sort();
  const selected = pins.find((pin) => pin.id === selectedId) ?? null;

  const emphasis = (pin: PlacePin) => {
    if (pin.id === selectedId) return "selected";
    if (highlightTripId) return pin.tripId === highlightTripId ? "highlighted" : "dimmed";
    if (focusTripId && pin.tripId !== focusTripId) return "dimmed";
    return "normal";
  };

  const closeCard = () => {
    setSelectedId(null);
    const target = returnFocus.current;
    if (target instanceof HTMLElement && target.isConnected) target.focus();
  };

  return (
    <div
      className="contents"
      onKeyDown={(event) => {
        if (event.key === "Escape" && selectedId) closeCard();
      }}
    >
      <GoogleMap
        key={colorScheme}
        id={instanceId}
        mapId={mapId}
        colorScheme={colorScheme}
        // Moving between screens reuses the map, which saves billable map loads.
        reuseMaps
        defaultCenter={HOME.center}
        defaultZoom={HOME.zoom}
        gestureHandling="greedy"
        disableDefaultUI
        clickableIcons={false}
        onClick={() => setSelectedId(null)}
        className="size-full"
      >
        {pins.map((pin) => {
          const tripName = names.get(pin.tripId) ?? "Trip";
          const state = emphasis(pin);
          return (
            <AdvancedMarker
              key={pin.id}
              position={{ lat: pin.lat, lng: pin.lng }}
              title={`${pin.title}, ${tripName}`}
              zIndex={state === "selected" ? 30 : state === "highlighted" ? 20 : state === "dimmed" ? 1 : 10}
              onClick={() => {
                returnFocus.current = document.activeElement;
                setSelectedId(pin.id);
              }}
            >
              <div
                className="trip-pin"
                data-emphasis={state}
                style={{ "--pin": colors.get(pin.tripId) } as CSSProperties}
              >
                {state === "selected" && <span className="trip-pin-label">{pin.title}</span>}
                <span className="trip-pin-head" aria-hidden="true">
                  {Array.from(tripName.trim())[0]?.toUpperCase()}
                </span>
              </div>
            </AdvancedMarker>
          );
        })}
        <Camera points={points} />
      </GoogleMap>

      {status !== APILoadingStatus.LOADED && (
        <Skeleton className="absolute inset-0 rounded-none" />
      )}

      <Controls mapInstanceId={instanceId} points={points} />

      {pins.length === 0 && (
        <p className="glass pointer-events-none absolute top-3 left-1/2 flex w-max max-w-[calc(100%-8rem)] -translate-x-1/2 items-center gap-2 rounded-2xl px-4 py-2 text-xs font-medium">
          <MapPin aria-hidden="true" className="size-4 shrink-0" />
          No places yet. Saved places will appear here.
        </p>
      )}

      {selected && (
        <PinCard
          key={selected.id}
          pin={selected}
          tripName={names.get(selected.tripId) ?? "Trip"}
          color={colors.get(selected.tripId)}
          href={tripBasePath ? `${tripBasePath}/${selected.tripId}` : undefined}
          mapInstanceId={instanceId}
          onClose={closeCard}
        />
      )}

      {children}
    </div>
  );
}

function Camera({ points }: { points: Point[] }) {
  const map = useMap();
  // A string dependency, so the camera only moves when the places change.
  const signature = JSON.stringify(points);
  useEffect(() => {
    if (map) fitTo(map, JSON.parse(signature) as Point[]);
  }, [map, signature]);
  return null;
}

function Controls({ mapInstanceId, points }: { mapInstanceId: string; points: Point[] }) {
  const map = useMap(mapInstanceId);
  if (!map) return null;
  const zoomBy = (delta: number) => map.setZoom((map.getZoom() ?? HOME.zoom) + delta);
  return (
    // Sits above Google's attribution, which has to stay visible.
    <div className="glass absolute right-3 bottom-7 flex flex-col rounded-2xl p-1">
      <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => zoomBy(1)}>
        <Plus />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => zoomBy(-1)}>
        <Minus />
      </Button>
      {points.length > 0 && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Fit all places"
          onClick={() => fitTo(map, points)}
        >
          <Scan />
        </Button>
      )}
    </div>
  );
}

function PinCard({
  pin,
  tripName,
  color,
  href,
  mapInstanceId,
  onClose,
}: {
  pin: PlacePin;
  tripName: string;
  color?: string;
  href?: string;
  mapInstanceId: string;
  onClose: () => void;
}) {
  const map = useMap(mapInstanceId);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    map?.panTo({ lat: pin.lat, lng: pin.lng });
  }, [map, pin.lat, pin.lng]);

  return (
    <div
      ref={ref}
      role="group"
      tabIndex={-1}
      aria-label={`${pin.title}, ${tripName}`}
      className="glass absolute bottom-7 left-3 flex w-[min(18rem,calc(100%-5.5rem))] flex-col gap-2 rounded-2xl p-3 animate-in fade-in-0 slide-in-from-bottom-2"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{pin.title}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full ring-1 ring-white/70"
              style={{ background: color }}
            />
            <span className="truncate">{tripName}</span>
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Close place" onClick={onClose}>
          <X />
        </Button>
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary-hover pointer-coarse:h-11"
        >
          Open trip
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </div>
  );
}
