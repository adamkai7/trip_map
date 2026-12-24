import type { JSONContent } from "@tiptap/core";
import { z } from "zod";

export const noteDocumentSchema = z.object({
  type: z.literal("doc"),
  content: z.array(z.record(z.string(), z.unknown())).optional(),
});

export type NoteDocument = JSONContent;

export type NoteSnapshot = {
  document: NoteDocument;
  version: number;
};

export type SaveNoteResult =
  | { status: "ok"; version: number }
  | { status: "conflict"; version: number; document: NoteDocument };