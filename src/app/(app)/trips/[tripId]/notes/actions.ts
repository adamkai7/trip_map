"use server";

import { fail, type ActionResult } from "@/lib/action-result";
import type { NoteDocument, SaveNoteResult } from "@/lib/notes/types";
import { noteDocumentSchema } from "@/lib/notes/types";
import { createClient } from "@/lib/supabase/server";

function parseSavePayload(data: unknown): SaveNoteResult | null {
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  if (row.status === "ok" && typeof row.version === "number") {
    return { status: "ok", version: row.version };
  }
  if (row.status === "conflict" && typeof row.version === "number") {
    const doc = noteDocumentSchema.safeParse(row.document);
    if (!doc.success) return null;
    return { status: "conflict", version: row.version, document: doc.data };
  }
  return null;
}

export async function saveTripNoteAction(
  tripId: string,
  document: NoteDocument,
  expectedVersion: number,
): Promise<ActionResult<SaveNoteResult>> {
  if (!noteDocumentSchema.safeParse(document).success) return fail("Invalid note.");
  const client = await createClient();
  const { data, error } = await client.rpc("save_trip_note", {
    p_trip: tripId,
    p_document: document,
    p_expected_version: expectedVersion,
  });
  if (error) return fail("Could not save the note.");
  const parsed = parseSavePayload(data);
  if (!parsed) return fail("Could not save the note.");
  return { ok: true, ...parsed };
}

export async function savePlaceNoteAction(
  tripId: string,
  placeId: string,
  document: NoteDocument,
  expectedVersion: number,
): Promise<ActionResult<SaveNoteResult>> {
  if (!noteDocumentSchema.safeParse(document).success) return fail("Invalid note.");
  const client = await createClient();
  const { data, error } = await client.rpc("save_place_note", {
    p_place: placeId,
    p_trip: tripId,
    p_document: document,
    p_expected_version: expectedVersion,
  });
  if (error) return fail("Could not save the note.");
  const parsed = parseSavePayload(data);
  if (!parsed) return fail("Could not save the note.");
  return { ok: true, ...parsed };
}