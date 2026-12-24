"use client";

import { cn } from "cn";
import type { TripSummary } from "@/lib/types";

/** Filter chips over the map: one per trip that has places. */
export function TripLegend({
  trips,
  colors,
  counts,
  value,
  onChange,
}: {
  trips: TripSummary[];
  colors: ReadonlyMap<string, string>;
  counts: ReadonlyMap<string, number>;
  value: string | null;
  onChange: (tripId: string | null) => void;
}) {
  const shown = trips.filter((trip) => counts.get(trip.id));
  if (shown.length < 2) return null;

  const chip = (pressed: boolean) =>
    cn(
      "inline-flex h-9 max-w-52 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-colors pointer-coarse:h-11",
      pressed ? "border border-primary bg-primary text-primary-foreground" : "glass"
    );

  return (
    <div
      role="group"
      aria-label="Show places from"
      className="absolute top-2 right-16 left-2 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]"
    >
      <button type="button" className={chip(!value)} aria-pressed={!value} onClick={() => onChange(null)}>
        All
      </button>
      {shown.map((trip) => (
        <button
          key={trip.id}
          type="button"
          className={chip(value === trip.id)}
          aria-pressed={value === trip.id}
          onClick={() => onChange(value === trip.id ? null : trip.id)}
        >
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full ring-1 ring-white/70"
            style={{ background: colors.get(trip.id) }}
          />
          <span className="truncate">{trip.name}</span>
          <span className="tabular-nums opacity-80">
            {counts.get(trip.id)}
            <span className="sr-only"> places</span>
          </span>
        </button>
      ))}
    </div>
  );
}
