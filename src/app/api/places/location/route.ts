import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { fetchPlaceLocation } from "@/lib/places/google";
import { canEditPlaces, myRoleOnTrip } from "@/lib/places/trip-role";
import { createClient } from "@/lib/supabase/server";

const querySchema = z.object({
  tripId: z.uuid(),
  placeId: z.string().min(1).max(200),
});

export async function GET(request: NextRequest) {
  if (!(await getUser())) return new NextResponse(null, { status: 401 });

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const client = await createClient();
  const role = await myRoleOnTrip(client, parsed.data.tripId);
  if (!canEditPlaces(role)) return new NextResponse(null, { status: 403 });

  try {
    const location = await fetchPlaceLocation(parsed.data.placeId);
    return NextResponse.json(
      { location },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Location lookup failed" }, { status: 502 });
  }
}