import type { TripSummary } from "@/lib/types";

// Every colour keeps white text at 4.5:1 or better.
export const TRIP_COLORS = [
  "#2563eb",
  "#c2410c",
  "#7c3aed",
  "#0f766e",
  "#be123c",
  "#a16207",
  "#4d7c0f",
  "#a21caf",
  "#0369a1",
  "#b91c1c",
] as const;

function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * One colour per trip, distinct until there are more trips than colours. Pass every
 * trip the person can see, so a trip keeps its colour from screen to screen.
 */
export function getTripColors(trips: ReadonlyArray<Pick<TripSummary, "id">>) {
  const colors = new Map<string, string>();
  const used = new Set<number>();
  for (const id of trips.map((trip) => trip.id).sort()) {
    let slot = hash(id) % TRIP_COLORS.length;
    while (used.size < TRIP_COLORS.length && used.has(slot)) {
      slot = (slot + 1) % TRIP_COLORS.length;
    }
    used.add(slot);
    colors.set(id, TRIP_COLORS[slot]);
  }
  return colors;
}
