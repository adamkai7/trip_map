"use client";

import { Check, ChevronsUpDown, Map as MapIcon, Plus } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getTripColors } from "@/components/map/trip-colors";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TripSummary } from "@/lib/types";

export function TripSwitcher({
  trips,
  currentTripId,
  basePath = "/trips",
  onCreateTrip,
}: {
  trips: TripSummary[];
  /** Defaults to the `tripId` route parameter; null means "All trips". */
  currentTripId?: string | null;
  basePath?: string;
  onCreateTrip?: () => void;
}) {
  const params = useParams<{ tripId?: string }>();
  const activeId = currentTripId === undefined ? (params.tripId ?? null) : currentTripId;
  const current = trips.find((trip) => trip.id === activeId);
  const colors = getTripColors(trips);

  const dot = (id: string) => (
    <span
      aria-hidden="true"
      className="size-2.5 shrink-0 rounded-full ring-1 ring-white/70"
      style={{ background: colors.get(id) }}
    />
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className="min-w-0 shrink justify-start gap-2 rounded-full px-3.5 font-semibold sm:max-w-72"
          />
        }
      >
        {current ? dot(current.id) : <MapIcon aria-hidden="true" />}
        <span className="sr-only">Switch trip, current: </span>
        <span className="truncate">{current?.name ?? "All trips"}</span>
        <ChevronsUpDown aria-hidden="true" className="ml-auto text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-72 max-w-[calc(100vw-1.5rem)]">
        <DropdownMenuItem render={<Link href={basePath} />} aria-current={activeId ? undefined : "page"}>
          <MapIcon aria-hidden="true" />
          All trips
          {!activeId && <Check aria-hidden="true" className="ml-auto" />}
        </DropdownMenuItem>
        {trips.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Trips</DropdownMenuLabel>
              {trips.map((trip) => (
                <DropdownMenuItem
                  key={trip.id}
                  render={<Link href={`${basePath}/${trip.id}`} />}
                  aria-current={trip.id === activeId ? "page" : undefined}
                >
                  {dot(trip.id)}
                  <span className="truncate">{trip.name}</span>
                  {trip.id === activeId && <Check aria-hidden="true" className="ml-auto" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </>
        )}
        {onCreateTrip && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onCreateTrip}>
              <Plus aria-hidden="true" />
              New trip
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
