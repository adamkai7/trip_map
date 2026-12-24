"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { TripFormDialog } from "@/components/trip-form-dialog";
import { Button } from "@/components/ui/button";

export function NewTripButton({ label = "New trip" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus /> {label}
      </Button>
      <TripFormDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
