"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { createTrip, updateTrip } from "@/app/(app)/trips/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TRIP_STATUSES, type TripStatus, type TripSummary } from "@/lib/types";

const STATUS_LABELS: Record<TripStatus, string> = {
  dreaming: "Dreaming",
  planning: "Planning",
  booked: "Booked",
};

const selectClass =
  "h-9 rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

/** Creates a trip, or edits the one passed in. */
export function TripFormDialog({
  trip,
  open,
  onOpenChange,
}: {
  trip?: TripSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{trip ? "Edit trip" : "New trip"}</DialogTitle>
        </DialogHeader>
        {open && <TripForm trip={trip} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function TripForm({ trip, onDone }: { trip?: TripSummary; onDone: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name") ?? ""),
      status: String(form.get("status")) as TripStatus,
      startDate: String(form.get("startDate") ?? ""),
      endDate: String(form.get("endDate") ?? ""),
    };
    setError(null);
    startTransition(async () => {
      if (trip) {
        const result = await updateTrip(trip.id, input);
        if (!result.ok) return setError(result.error);
        toast.success("Trip saved");
        onDone();
        router.refresh();
      } else {
        const result = await createTrip(input);
        if (!result.ok) return setError(result.error);
        onDone();
        router.push(`/trips/${result.id}`);
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="trip-name">Name</Label>
        <Input id="trip-name" name="name" defaultValue={trip?.name} required maxLength={120} placeholder="Europe 2027" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="trip-status">Status</Label>
        <select id="trip-status" name="status" defaultValue={trip?.status ?? "dreaming"} className={selectClass}>
          {TRIP_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="trip-start">Start date</Label>
          <Input id="trip-start" name="startDate" type="date" defaultValue={trip?.startDate ?? ""} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="trip-end">End date</Label>
          <Input id="trip-end" name="endDate" type="date" defaultValue={trip?.endDate ?? ""} />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : trip ? "Save" : "Create trip"}
        </Button>
      </DialogFooter>
    </form>
  );
}
