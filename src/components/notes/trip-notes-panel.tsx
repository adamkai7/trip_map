"use client";

import { savePlaceNoteAction, saveTripNoteAction } from "@/app/(app)/trips/[tripId]/notes/actions";
import type { NoteSnapshot, SaveNoteResult } from "@/lib/notes/types";
import type { PlacePin, TripRole } from "@/lib/types";
import { NoteEditor } from "./note-editor";

export function TripNotesPanel({
  tripId,
  role,
  tripNote,
  pins,
  placeNotes,
}: {
  tripId: string;
  role: TripRole;
  tripNote: NoteSnapshot;
  pins: PlacePin[];
  placeNotes: Record<string, NoteSnapshot>;
}) {
  const canEdit = role === "owner" || role === "editor";

  async function saveTrip(document: NoteSnapshot["document"], expectedVersion: number) {
    const result = await saveTripNoteAction(tripId, document, expectedVersion);
    if (!result.ok) throw new Error(result.error);
    return unwrapSave(result);
  }

  return (
    <div className="flex flex-col gap-6">
      <NoteEditor
        label="Trip note"
        canEdit={canEdit}
        initial={tripNote}
        showGettingAround
        onSave={saveTrip}
      />
      {pins.map((pin) => (
        <NoteEditor
          key={pin.id}
          label={`${pin.title} note`}
          canEdit={canEdit}
          initial={placeNotes[pin.id] ?? { document: { type: "doc", content: [] }, version: 0 }}
          onSave={async (document, expectedVersion) => {
            const result = await savePlaceNoteAction(tripId, pin.id, document, expectedVersion);
            if (!result.ok) throw new Error(result.error);
            return unwrapSave(result);
          }}
        />
      ))}
    </div>
  );
}

function unwrapSave(result: Awaited<ReturnType<typeof saveTripNoteAction>>): SaveNoteResult {
  if (!result.ok) throw new Error(result.error);
  if (result.status === "ok") return { status: "ok", version: result.version };
  return { status: "conflict", version: result.version, document: result.document };
}