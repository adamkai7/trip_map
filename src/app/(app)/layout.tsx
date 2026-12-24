import type { ReactNode } from "react";
import { AccessSyncBanner } from "@/components/access-sync-banner";
import { SignedInChrome } from "@/components/signed-in-chrome";
import { syncAccessListsFromEnv } from "@/lib/access-sync";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sourceUrl } from "@/lib/source-link";
import { listTrips, myAccess } from "@/lib/trips";

export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [client, sync] = await Promise.all([createClient(), syncAccessListsFromEnv()]);
  const [trips, access] = await Promise.all([listTrips(client), myAccess(client)]);

  return (
    <SignedInChrome
      user={user}
      trips={trips}
      canCreateTrips={access.canCreateTrips}
      sourceHref={sourceUrl()}
    >
      {sync.status === "error" && sync.message && <AccessSyncBanner message={sync.message} />}
      {children}
    </SignedInChrome>
  );
}