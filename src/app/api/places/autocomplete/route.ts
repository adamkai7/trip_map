import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { autocompletePlaces } from "@/lib/places/google";
import { canEditPlaces, myRoleOnTrip } from "@/lib/places/trip-role";
import { createClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  tripId: z.uuid(),
  input: z.string().trim().min(2).max(120),
  sessionToken: z.string().min(8).max(120),
  biasLat: z.number().min(-90).max(90).optional(),
  biasLng: z.number().min(-180).max(180).optional(),
});

export async function POST(request: NextRequest) {
  if (!(await getUser())) return new NextResponse(null, { status: 401 });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const client = await createClient();
  const role = await myRoleOnTrip(client, parsed.data.tripId);
  if (!canEditPlaces(role)) return new NextResponse(null, { status: 403 });

  try {
    const suggestions = await autocompletePlaces(parsed.data);
    return NextResponse.json(
      { suggestions },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Search is unavailable" }, { status: 502 });
  }
}