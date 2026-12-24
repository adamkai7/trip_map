"use client";

import { Button } from "@/components/ui/button";

export function NoteConflictBanner({
  onKeepMine,
  onKeepTheirs,
}: {
  onKeepMine: () => void;
  onKeepTheirs: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft p-3 text-sm"
    >
      <p className="font-medium">This note changed on the server while you were typing.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" type="button" onClick={onKeepMine}>
          Keep mine
        </Button>
        <Button size="sm" type="button" variant="outline" onClick={onKeepTheirs}>
          Keep theirs
        </Button>
      </div>
    </div>
  );
}