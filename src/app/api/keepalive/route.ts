import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isCronRequest } from "@/lib/cron-auth";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

// Supabase pauses a free project after about a week with too little use, and
// says a few requests a day are usually enough.
const READS = 5;

export async function GET(request: NextRequest) {
  if (!isCronRequest(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return new NextResponse(null, { status: 401 });
  }
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!publicEnv.supabaseUrl || !secretKey) return new NextResponse(null, { status: 503 });

  const admin = createClient<Database>(publicEnv.supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  for (let read = 0; read < READS; read += 1) {
    const { error } = await admin.rpc("ping");
    if (error) {
      console.error(`Keep-awake read failed: ${error.message}`);
      return new NextResponse(null, { status: 502 });
    }
  }
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
