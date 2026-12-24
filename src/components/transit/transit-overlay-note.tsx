/** Shown when transit tiles are unavailable (no Transitland key). */
export function TransitOverlayNote() {
  return (
    <p className="glass pointer-events-none absolute bottom-3 left-3 max-w-xs rounded-2xl px-3 py-2 text-xs text-foreground shadow-card">
      Transit line overlay is off until{" "}
      <code className="rounded-sm bg-muted px-1">TRANSITLAND_API_KEY</code> is set in server settings.
    </p>
  );
}