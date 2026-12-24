"use client";

import { Eye, Pencil, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { PhotoGallery } from "@/components/media/photo-gallery";
import { TripNotesPanel } from "@/components/notes/trip-notes-panel";
import { PlacesPanel } from "@/components/places/places-panel";
import { StatusBadge, formatTripDates, tripCoverStyle, tripDayCount } from "@/components/ui/trip-meta";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MediaPhoto } from "@/lib/media/types";
import type { NoteSnapshot } from "@/lib/notes/types";
import type { PlacePin, TripRole, TripSummary } from "@/lib/types";

const ROLES: Record<TripRole, { label: string; detail: string; icon: typeof Eye }> = {
  owner: { label: "Owner", detail: "You can edit and share this trip.", icon: ShieldCheck },
  editor: { label: "Editor", detail: "You can edit this trip.", icon: Pencil },
  viewer: { label: "Viewer", detail: "You can look, but not change anything.", icon: Eye },
};

export function TripPanel({
  trip,
  role,
  color,
  coverImageUrl,
  pins = [],
  tripNote,
  placeNotes,
  photos,
  photoThumbUrls,
  coverMediaId,
  actions,
  children,
}: {
  trip: TripSummary;
  role: TripRole;
  color: string;
  coverImageUrl?: string | null;
  pins?: PlacePin[];
  tripNote: NoteSnapshot;
  placeNotes: Record<string, NoteSnapshot>;
  photos: MediaPhoto[];
  photoThumbUrls: Record<string, string>;
  coverMediaId: string | null;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const days = tripDayCount(trip);
  const { label, detail, icon: RoleIcon } = ROLES[role];

  return (
    <div className="flex flex-col gap-4 p-3 md:p-4">
      <div
        className="flex flex-col justify-end gap-2 rounded-4xl p-4 text-white shadow-card md:min-h-36 md:p-5"
        style={
          coverImageUrl
            ? {
                backgroundImage: `linear-gradient(180deg, rgb(0 0 0 / 0.15), rgb(0 0 0 / 0.55)), url(${coverImageUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : tripCoverStyle(color)
        }
      >
        <StatusBadge status={trip.status} className="bg-black/50 text-white" />
        <h1 className="text-2xl leading-tight font-bold break-words md:text-3xl">{trip.name}</h1>
      </div>

      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}

      <Tabs defaultValue="overview" className="gap-3">
        <TabsList className="w-full">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="places">Places</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="flex flex-col gap-4">
          <dl className="grid grid-cols-[1fr_auto] gap-2">
            <div className="rounded-2xl border bg-card p-3">
              <dt className="text-xs font-medium text-muted-foreground">Dates</dt>
              <dd className="text-sm font-semibold tabular-nums">{formatTripDates(trip)}</dd>
            </div>
            <div className="min-w-20 rounded-2xl border bg-card p-3 text-center">
              <dt className="text-xs font-medium text-muted-foreground">
                {days === 1 ? "Day" : "Days"}
              </dt>
              <dd className="text-sm font-semibold tabular-nums">{days ?? "–"}</dd>
            </div>
          </dl>

          <p className="flex items-center gap-3 rounded-2xl border bg-card p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
              <RoleIcon aria-hidden="true" className="size-4" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold">{label}</span>
              <span className="text-xs text-muted-foreground">{detail}</span>
            </span>
          </p>

          {children}
          <PhotoGallery
            tripId={trip.id}
            role={role}
            pins={pins}
            photos={photos}
            thumbUrls={photoThumbUrls}
            coverMediaId={coverMediaId}
          />
        </TabsContent>

        <TabsContent value="places">
          <PlacesPanel tripId={trip.id} role={role} pins={pins} />
        </TabsContent>

        <TabsContent value="notes">
          <TripNotesPanel
            tripId={trip.id}
            role={role}
            tripNote={tripNote}
            pins={pins}
            placeNotes={placeNotes}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}