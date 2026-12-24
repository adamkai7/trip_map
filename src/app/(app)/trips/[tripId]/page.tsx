import { TripActions } from "@/components/trip-actions";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getTrip, listMembers, listPins, listTrips, myAccess } from "@/lib/trips";
import { tripId as tripIdSchema } from "@/lib/trip-input";

export default async function TripPage({ params }: PageProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  await requireUser();
  const client = await createClient();
  const found = tripIdSchema.safeParse(tripId).success ? await getTrip(client, tripId) : null;

  // Unknown and forbidden trips look the same, and no map code loads for them.
  if (!found) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <h1 className="text-2xl font-bold">No access</h1>
      </main>
    );
  }

  const [members, access, pins, trips] = await Promise.all([
    found.role === "viewer" ? Promise.resolve([]) : listMembers(client, tripId),
    myAccess(client),
    listPins(client, tripId),
    listTrips(client),
  ]);

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">{found.trip.name}</h1>
      <TripActions trip={found.trip} role={found.role} members={members} canDuplicate={access.canCreateTrips} />
      <p>
        {pins.length} places, {trips.length} trips
      </p>
    </main>
  );
}
