import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { exportData } from "@/lib/backup";
import { createClient } from "@/lib/supabase/server";

/** The super user's download of every trip. Supabase Free keeps no backups. */
export async function GET() {
  if (!(await getUser())) return new NextResponse(null, { status: 401 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_access");
  if (error || !data?.[0]?.is_super) return new NextResponse(null, { status: 403 });

  const backup = await exportData(supabase);
  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="trip-map-backup-${backup.exportedAt.slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
