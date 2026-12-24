export type EmbedProvider = "youtube" | "instagram" | "tiktok" | "link";

export type ParsedEmbed = {
  provider: EmbedProvider;
  /** Provider-native id when known. */
  id: string;
  /** Canonical open URL. */
  url: string;
  label?: string;
};

export type EmbedAttrs = {
  provider: EmbedProvider;
  id: string;
  url: string;
};