"use client";

import { Copy, Pencil, Share2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { duplicateTrip } from "@/app/(app)/trips/actions";
import { DeleteTripDialog } from "@/components/delete-trip-dialog";
import { ShareDialog } from "@/components/share-dialog";
import { TripFormDialog } from "@/components/trip-form-dialog";
import { Button } from "@/components/ui/button";
import type { TripMember } from "@/lib/trips";
import type { TripRole, TripSummary } from "@/lib/types";

/** The buttons a person sees for a trip depend on their role; the database enforces the same. */
export function TripActions({
  trip,
  role,
  members,
  canDuplicate,
}: {
  trip: TripSummary;
  role: TripRole;
  members: TripMember[];
  canDuplicate: boolean;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"edit" | "share" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const close = (open: boolean) => !open && setDialog(null);
  const isOwner = role === "owner";

  if (role === "viewer") return null;

  function duplicate() {
    startTransition(async () => {
      const result = await duplicateTrip(trip.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Trip duplicated");
      router.push(`/trips/${result.id}`);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => setDialog("share")}>
        <Share2 /> Share
      </Button>
      <Button variant="outline" onClick={() => setDialog("edit")}>
        <Pencil /> Edit
      </Button>
      {isOwner && canDuplicate && (
        <Button variant="outline" onClick={duplicate} disabled={pending}>
          <Copy /> Duplicate
        </Button>
      )}
      {isOwner && (
        <Button variant="destructive" onClick={() => setDialog("delete")}>
          <Trash2 /> Delete
        </Button>
      )}

      <TripFormDialog trip={trip} open={dialog === "edit"} onOpenChange={close} />
      <ShareDialog
        trip={trip}
        members={members}
        canManage={isOwner}
        open={dialog === "share"}
        onOpenChange={close}
      />
      <DeleteTripDialog trip={trip} open={dialog === "delete"} onOpenChange={close} />
    </div>
  );
}
