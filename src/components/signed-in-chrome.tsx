"use client";

import { useState, type ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { TripFormDialog } from "@/components/trip-form-dialog";
import { TripSwitcher } from "@/components/trip-switcher";
import type { TripSummary } from "@/lib/types";

export function SignedInChrome({
  user,
  trips,
  canCreateTrips,
  sourceHref,
  children,
}: {
  user: { email: string };
  trips: TripSummary[];
  canCreateTrips: boolean;
  sourceHref: string;
  children: ReactNode;
}) {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <>
      <AppHeader
        user={{ email: user.email }}
        switcher={
          <TripSwitcher
            trips={trips}
            onCreateTrip={canCreateTrips ? () => setCreateOpen(true) : undefined}
          />
        }
        sourceHref={sourceHref}
        signOutAction="/auth/signout"
      />
      {canCreateTrips && <TripFormDialog open={createOpen} onOpenChange={setCreateOpen} />}
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </>
  );
}