"use client";

import Script from "next/script";
import { ExternalLink } from "lucide-react";
import type { EmbedAttrs } from "@/lib/embeds/types";
export function EmbedView({ provider, id, url }: EmbedAttrs) {
  if (provider === "youtube") {
    return (
      <div className="trip-embed-frame">
        <iframe
          title="YouTube video"
          className="aspect-video w-full rounded-xl"
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
        <OpenOriginal href={url} />
      </div>
    );
  }

  if (provider === "tiktok") {
    return (
      <div className="trip-embed-frame">
        <iframe
          title="TikTok video"
          className="aspect-[9/16] max-h-96 w-full rounded-xl"
          src={`https://www.tiktok.com/player/v1/${encodeURIComponent(id)}`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media"
        />
        <OpenOriginal href={url} />
      </div>
    );
  }

  if (provider === "instagram") {
    return (
      <div className="trip-embed-frame">
        <blockquote
          className="instagram-media"
          data-instgrm-permalink={url}
          data-instgrm-version="14"
        />
        <Script src="https://www.instagram.com/embed.js" strategy="lazyOnload" />
        <OpenOriginal href={url} />
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-muted/40 p-3">
      <p className="text-sm font-medium break-all">{url}</p>
      <OpenOriginal href={url} />
    </div>
  );
}

function OpenOriginal({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
    >
      Open original <ExternalLink aria-hidden="true" className="size-3.5" />
    </a>
  );
}