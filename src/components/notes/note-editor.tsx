"use client";

import Link from "@tiptap/extension-link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { isAllowedLinkHref, parseEmbedUrl } from "@/lib/embeds/parse";
import { gettingAroundTemplate, isEmptyNote } from "@/lib/notes/getting-around";
import type { NoteDocument, NoteSnapshot, SaveNoteResult } from "@/lib/notes/types";
import { EmbedExtension } from "@/lib/tiptap/embed-extension";
import { NoteConflictBanner } from "./note-conflict";

const DEBOUNCE_MS = 1200;
const MAX_INTERVAL_MS = 15_000;

export function NoteEditor({
  label,
  canEdit,
  initial,
  showGettingAround,
  onSave,
}: {
  label: string;
  canEdit: boolean;
  initial: NoteSnapshot;
  showGettingAround?: boolean;
  onSave: (document: NoteDocument, expectedVersion: number) => Promise<SaveNoteResult>;
}) {
  const versionRef = useRef(initial.version);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [conflict, setConflict] = useState<NoteSnapshot | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFlush = useRef<number | null>(null);
  const pendingDoc = useRef<NoteDocument | null>(null);

  const editor = useEditor({
    editable: canEdit,
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
        validate: (href) => isAllowedLinkHref(href),
      }),
      EmbedExtension,
    ],
    content:
      showGettingAround && isEmptyNote(initial.document) ? gettingAroundTemplate() : initial.document,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm dark:prose-invert min-h-32 max-w-none rounded-xl border bg-background p-3 focus:outline-none",
        "aria-label": label,
      },
      handlePaste(view, event) {
        const text = event.clipboardData?.getData("text/plain")?.trim();
        if (!text) return false;
        const embed = parseEmbedUrl(text);
        if (!embed || embed.provider === "link") return false;
        event.preventDefault();
        view.dispatch(
          view.state.tr.replaceSelectionWith(
            view.state.schema.nodes.tripEmbed.create({
              provider: embed.provider,
              id: embed.id,
              url: embed.url,
            }),
          ),
        );
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => {
      pendingDoc.current = ed.getJSON();
      scheduleSave();
    },
  });

  const flush = useCallback(async () => {
    if (!canEdit || !pendingDoc.current) return;
    const document = pendingDoc.current;
    pendingDoc.current = null;
    setSaveState("saving");
    const result = await onSave(document, versionRef.current);
    if (result.status === "ok") {
      versionRef.current = result.version;
      setSaveState("saved");
      setConflict(null);
      lastFlush.current = performance.now();
      return;
    }
    setConflict({ document: result.document, version: result.version });
    setSaveState("error");
    toast.error("Someone else saved this note first.");
  }, [canEdit, onSave]);

  const scheduleSave = useCallback(() => {
    if (!canEdit) return;
    if (timer.current) clearTimeout(timer.current);
    const elapsed = performance.now() - (lastFlush.current ?? performance.now());
    const delay = elapsed >= MAX_INTERVAL_MS ? 0 : DEBOUNCE_MS;
    timer.current = setTimeout(() => void flush(), delay);
  }, [canEdit, flush]);

  useEffect(() => {
    lastFlush.current = performance.now();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!editor) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{label}</h3>
        {canEdit && (
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {saveState === "saving" && "Saving…"}
            {saveState === "saved" && "Saved"}
            {saveState === "error" && "Could not save"}
          </span>
        )}
      </div>
      {conflict && (
        <NoteConflictBanner
          onKeepMine={() => {
            setConflict(null);
            void flush();
          }}
          onKeepTheirs={() => {
            editor.commands.setContent(conflict.document, { emitUpdate: false });
            versionRef.current = conflict.version;
            setConflict(null);
            setSaveState("saved");
          }}
        />
      )}
      <EditorContent editor={editor} />
      {canEdit && (
        <p className="text-xs text-muted-foreground">
          Paste a YouTube, Instagram or TikTok link on its own line to embed it.
        </p>
      )}
    </div>
  );
}
