import Link from "next/link";
import { NewTripButton } from "@/components/new-trip-button";
import { createClient } from "@/lib/supabase/server";
import { listTrips, myAccess } from "@/lib/trips";

export default async function AllTripsPage() {
  const client = await createClient();
  const [trips, access] = await Promise.all([listTrips(client), myAccess(client)]);

  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">All trips</h1>
      {access.canCreateTrips && <NewTripButton />}
      <ul>
        {trips.map((trip) => (
          <li key={trip.id}>
            <Link href={`/trips/${trip.id}`}>{trip.name}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
