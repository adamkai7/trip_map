import type pg from "pg";
import { addPlace, createTrip, invite, resetData, setAccessLists, signUp } from "./helpers";

export const SUPER = "super@example.test";

/**
 * Two owners with one trip each, an editor and a viewer on the first, a stranger
 * and a super user.
 */
export async function makeWorld(db: pg.Client) {
  await resetData(db);
  await setAccessLists(SUPER, ["owner@example.test", "other-owner@example.test"]);

  const superUser = await signUp(db, SUPER);
  const owner = await signUp(db, "owner@example.test");
  const editor = await signUp(db, "editor@example.test");
  const viewer = await signUp(db, "viewer@example.test");
  const otherOwner = await signUp(db, "other-owner@example.test");
  const stranger = await signUp(db, "stranger@example.test");

  const trip = await createTrip(owner, "London and Paris");
  await invite(owner, trip.id, editor.email, "editor");
  await invite(owner, trip.id, viewer.email, "viewer");
  const placeId = await addPlace(owner, trip.id, "British Museum");

  const otherTrip = await createTrip(otherOwner, "Rome");
  const otherPlaceId = await addPlace(otherOwner, otherTrip.id, "Pantheon");

  return { superUser, owner, editor, viewer, otherOwner, stranger, trip, placeId, otherTrip, otherPlaceId };
}

export type World = Awaited<ReturnType<typeof makeWorld>>;
