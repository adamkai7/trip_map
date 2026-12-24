import type { ReactNode } from "react";
import { AccessSyncBanner } from "@/components/access-sync-banner";
import { SignedInChrome } from "@/components/signed-in-chrome";
import { ACCESS_SYNC_PUBLIC_MESSAGE, runAccessListSync } from "@/lib/access-sync";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sourceUrl } from "@/lib/source-link";
import { listTrips, myAccess } from "@/lib/trips";

export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const client = await createClient();
  const [trips, access, sync] = await Promise.all([
    listTrips(client),
    myAccess(client),
    runAccessListSync(),
  ]);

  const syncError =
    sync.status === "error"
      ? access.isSuper && sync.message
        ? sync.message
        : ACCESS_SYNC_PUBLIC_MESSAGE
      : null;

  return (
    <SignedInChrome
      user={user}
      trips={trips}
      canCreateTrips={access.canCreateTrips}
      sourceHref={sourceUrl()}
    >
      {syncError && <AccessSyncBanner message={syncError} detailed={access.isSuper} />}
      {children}
    </SignedInChrome>
  );
}