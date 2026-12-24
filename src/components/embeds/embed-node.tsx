"use client";

import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { EmbedView } from "./embed-view";
import type { EmbedAttrs } from "@/lib/embeds/types";

export function EmbedNodeView({ node }: NodeViewProps) {
  const attrs = node.attrs as EmbedAttrs;
  return (
    <NodeViewWrapper className="my-2">
      <EmbedView {...attrs} />
    </NodeViewWrapper>
  );
}