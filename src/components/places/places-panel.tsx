"use client";

import { ExternalLink, MapPin, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createCustomPlace,
  deletePlace,
  updatePlace,
} from "@/app/(app)/trips/[tripId]/places/actions";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { directionsUrl } from "@/lib/places/directions";
import { PLACE_CATEGORIES, type PlaceCategory } from "@/lib/places/types";
import type { PlacePin, TripRole } from "@/lib/types";

export function PlacesPanel({
  tripId,
  role,
  pins,
}: {
  tripId: string;
  role: TripRole;
  pins: PlacePin[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<PlaceCategory | "all">("all");
  const [pending, startTransition] = useTransition();
  const canEdit = role === "owner" || role === "editor";

  const visible = useMemo(
    () => (filter === "all" ? pins : pins.filter((p) => p.category === filter)),
    [filter, pins],
  );

  function addSample() {
    startTransition(() => {
      void (async () => {
        const result = await createCustomPlace({
          tripId,
          title: "New place",
          lat: 51.5,
          lng: -0.12,
          category: "sight",
        });
        if (!result.ok) return toast.error(result.error);
        toast.success("Place added");
        router.refresh();
      })();
    });
  }

  return (
    <section aria-labelledby="trip-places-heading" className="rounded-4xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="trip-places-heading" className="text-base font-bold">
          Places
        </h2>
        {canEdit && (
          <Button size="sm" variant="outline" disabled={pending} onClick={addSample}>
            Add place
          </Button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label="All" />
        {PLACE_CATEGORIES.map((category) => (
          <FilterChip
            key={category}
            active={filter === category}
            onClick={() => setFilter(category)}
            label={category}
          />
        ))}
      </div>
      {visible.length === 0 ? (
        <EmptyState icon={MapPin} title="No places yet" className="py-5" />
      ) : (
        <ul className="mt-2 flex flex-col divide-y">
          {visible.map((pin) => (
            <li key={pin.id} className="flex flex-col gap-2 py-2.5">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1 size-2.5 shrink-0 rounded-full ring-1 ring-white/70"
                  style={{ background: pin.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium break-words">{pin.title}</p>
                  <p className="text-xs text-muted-foreground capitalize">{pin.category}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Directions to ${pin.title}`}
                    render={
                      <a
                        href={directionsUrl({
                          lat: pin.lat,
                          lng: pin.lng,
                          googlePlaceId: pin.googlePlaceId,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                      />
                    }
                  >
                    <ExternalLink className="size-4" />
                  </Button>
                  {canEdit && (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Delete ${pin.title}`}
                      disabled={pending}
                      onClick={() => {
                        startTransition(() => {
                          void (async () => {
                            const result = await deletePlace(tripId, pin.id);
                            if (!result.ok) return toast.error(result.error);
                            router.refresh();
                          })();
                        });
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
              {canEdit && (
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={pin.visited}
                    onChange={() => {
                      startTransition(() => {
                        void (async () => {
                          const result = await updatePlace({
                            placeId: pin.id,
                            tripId,
                            visited: !pin.visited,
                          });
                          if (!result.ok) return toast.error(result.error);
                          router.refresh();
                        })();
                      });
                    }}
                  />
                  Visited
                </label>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      }`}
    >
      {label}
    </button>
  );
}