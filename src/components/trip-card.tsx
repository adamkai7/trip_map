/*
 * Derived from liketrek/TREK client/src/pages/DashboardPage.tsx and
 * client/src/styles/dashboard.css @ b97d3b49, AGPL-3.0. Modified 2026-12-24.
 */
"use client";

import { cn } from "cn";
import Link from "next/link";
import { useId, type ReactNode } from "react";
import { StatusBadge, TripDates, tripCoverStyle } from "@/components/ui/trip-meta";
import type { TripSummary } from "@/lib/types";

export function TripCard({
  trip,
  color,
  href = `/trips/${trip.id}`,
  placeCount,
  actions,
  highlighted,
  onHighlightChange,
}: {
  trip: TripSummary;
  color: string;
  href?: string;
  placeCount?: number;
  /** Controls in the top right corner, such as a menu. */
  actions?: ReactNode;
  highlighted?: boolean;
  onHighlightChange?: (highlighted: boolean) => void;
}) {
  const nameId = useId();
  const metaId = useId();

  return (
    <article
      className={cn(
        "group relative isolate overflow-hidden rounded-4xl border bg-card shadow-card transition-[translate,box-shadow] duration-200 ease-out-quint hover:-translate-y-0.5 hover:shadow-elevated",
        highlighted && "-translate-y-0.5 shadow-elevated"
      )}
      onPointerEnter={() => onHighlightChange?.(true)}
      onPointerLeave={() => onHighlightChange?.(false)}
      onFocus={() => onHighlightChange?.(true)}
      onBlur={() => onHighlightChange?.(false)}
    >
      <div className="flex h-32 flex-col justify-between p-4 text-white" style={tripCoverStyle(color)}>
        <div className="flex items-start justify-between gap-2">
          <StatusBadge status={trip.status} className="bg-black/50 text-white" />
        </div>
        <h2 id={nameId} className="line-clamp-2 text-xl leading-tight font-bold break-words">
          {trip.name}
        </h2>
      </div>
      <div id={metaId} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-xs font-medium text-muted-foreground">
        <TripDates trip={trip} />
        {placeCount !== undefined && (
          <span className="tabular-nums">
            {placeCount} {placeCount === 1 ? "place" : "places"}
          </span>
        )}
      </div>
      <Link
        href={href}
        aria-labelledby={nameId}
        aria-describedby={metaId}
        className="focus-inset absolute inset-0 rounded-[inherit]"
      />
      {actions && <div className="absolute top-3 right-3">{actions}</div>}
    </article>
  );
}
