import { AllTripsView } from "@/components/map/all-trips-view";
import { NewTripButton } from "@/components/new-trip-button";
import { createClient } from "@/lib/supabase/server";
import { listPins, listTrips, myAccess } from "@/lib/trips";

export default async function AllTripsPage() {
  const client = await createClient();
  const [trips, pins, access] = await Promise.all([
    listTrips(client),
    listPins(client),
    myAccess(client),
  ]);

  return (
    <AllTripsView
      trips={trips}
      pins={pins}
      createAction={access.canCreateTrips ? <NewTripButton /> : undefined}
    />
  );
}