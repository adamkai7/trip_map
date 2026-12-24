/** Per-person transit overlay prefs (stored in trip_views.transit_prefs). */
export type TransitPrefs = {
  enabled?: boolean;
  hiddenLines?: string[];
  hiddenOperators?: string[];
  modes?: Record<string, boolean>;
};