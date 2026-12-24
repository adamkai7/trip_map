import { z } from "zod";
import { TRIP_STATUSES } from "./types";

const optionalDate = z
  .union([z.iso.date(), z.literal(""), z.null()])
  .optional()
  .transform((value) => value || null);

export const tripInput = z
  .object({
    name: z.string().trim().min(1, "Give the trip a name.").max(120, "Keep the name under 120 characters."),
    status: z.enum(TRIP_STATUSES),
    startDate: optionalDate,
    endDate: optionalDate,
  })
  .refine((trip) => !trip.startDate || !trip.endDate || trip.endDate >= trip.startDate, {
    message: "The end date is before the start date.",
    path: ["endDate"],
  });
export type TripInput = z.input<typeof tripInput>;

export const inviteInput = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email("Enter the person's Google email address.")),
  role: z.enum(["editor", "viewer"]),
});
export type InviteInput = z.input<typeof inviteInput>;

export const tripId = z.uuid();

/** "Name (copy)", kept within the database's limit. */
export function copyName(name: string): string {
  const suffix = " (copy)";
  return `${name.slice(0, 120 - suffix.length).trimEnd()}${suffix}`;
}
