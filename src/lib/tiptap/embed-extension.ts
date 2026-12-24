import { mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { EmbedNodeView } from "@/components/embeds/embed-node";
import type { EmbedAttrs } from "@/lib/embeds/types";

export const EmbedExtension = Node.create({
  name: "tripEmbed",
  group: "block",
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      provider: { default: "link" as EmbedAttrs["provider"] },
      id: { default: "" },
      url: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-trip-embed="true"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-trip-embed": "true", class: "trip-embed" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(EmbedNodeView);
  },
});