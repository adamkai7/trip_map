import { TripView } from "@/components/map/trip-view";
import { NoAccess } from "@/components/no-access";
import { TripActions } from "@/components/trip-actions";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getTrip, listMembers, listPins, listTrips, myAccess } from "@/lib/trips";
import { loadCoverMediaId, signedCoverUrl } from "@/lib/media/cover";
import { listTripPhotos, signedThumbUrls } from "@/lib/media/list";
import { loadPlaceNotesForTrip } from "@/lib/notes/load-place-notes";
import { loadTripNote } from "@/lib/notes/load";
import { loadTripMapView } from "@/lib/view/trip-view";
import { tripId as tripIdSchema } from "@/lib/trip-input";

export default async function TripPage({ params }: PageProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  const user = await requireUser();
  const client = await createClient();
  const found = tripIdSchema.safeParse(tripId).success ? await getTrip(client, tripId) : null;

  // Unknown and forbidden trips look the same, and no map code loads for them.
  if (!found) {
    return <NoAccess email={user.email} signOutAction="/auth/signout" />;
  }

  const [members, access, pins, trips, mapView, tripNote, placeNotes, photos, coverMediaId] =
    await Promise.all([
      found.role === "viewer" ? Promise.resolve([]) : listMembers(client, tripId),
      myAccess(client),
      listPins(client, tripId),
      listTrips(client),
      loadTripMapView(client, tripId),
      loadTripNote(client, tripId),
      loadPlaceNotesForTrip(client, tripId),
      listTripPhotos(client, tripId),
      loadCoverMediaId(client, tripId),
    ]);

  const [photoThumbUrls, coverImageUrl] = await Promise.all([
    signedThumbUrls(client, photos),
    signedCoverUrl(client, tripId, coverMediaId),
  ]);

  return (
    <TripView
      trip={found.trip}
      trips={trips}
      role={found.role}
      pins={pins}
      mapView={mapView}
      tripNote={tripNote}
      placeNotes={placeNotes}
      photos={photos}
      photoThumbUrls={Object.fromEntries(photoThumbUrls)}
      coverMediaId={coverMediaId}
      coverImageUrl={coverImageUrl}
      actions={
        <TripActions
          trip={found.trip}
          role={found.role}
          members={members}
          canDuplicate={access.canCreateTrips}
        />
      }
    />
  );
}