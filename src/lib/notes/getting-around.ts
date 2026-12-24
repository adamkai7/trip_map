import type { NoteDocument } from "./types";

const LINKS = [
  { label: "Trainline", href: "https://www.thetrainline.com/" },
  { label: "DB Navigator", href: "https://www.bahn.de/" },
  { label: "SNCF Connect", href: "https://www.sncf-connect.com/" },
  { label: "Trenitalia", href: "https://www.trenitalia.com/" },
  { label: "Renfe", href: "https://www.renfe.com/" },
  { label: "FlixBus", href: "https://www.flixbus.com/" },
] as const;

export function isEmptyNote(doc: NoteDocument): boolean {
  const content = doc.content ?? [];
  if (content.length === 0) return true;
  return content.every((block) => {
    if (block.type !== "paragraph") return false;
    const inner = block.content ?? [];
    return inner.length === 0;
  });
}

export function gettingAroundTemplate(): NoteDocument {
  return {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Getting around" }] },
      {
        type: "bulletList",
        content: LINKS.map((link) => ({
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: link.label,
                  marks: [{ type: "link", attrs: { href: link.href, target: "_blank", rel: "noopener" } }],
                },
              ],
            },
          ],
        })),
      },
    ],
  };
}