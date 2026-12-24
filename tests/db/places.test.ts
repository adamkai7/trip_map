import type pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { connect, DENIED, expectNoRows, rows } from "./helpers";
import { makeWorld, type World } from "./world";

let db: pg.Client;
let w: World;

beforeEach(async () => {
  db ??= await connect();
  w = await makeWorld(db);
});
afterAll(() => db.end());

const titles = async (tripId: string) =>
  (await rows(db, "select title from public.places where trip_id = $1 order by title", [tripId])).map(
    (row) => row.title,
  );

const pin = (tripId: string) => ({ trip_id: tripId, title: "Louvre", lat: 48.86, lng: 2.33 });

describe("places", () => {
  it("shows a trip's pins to its members, and no one else's", async () => {
    for (const person of [w.owner, w.editor, w.viewer]) {
      const { data } = await person.client.from("places").select("title");
      expect(data).toEqual([{ title: "British Museum" }]);
    }
  });

  it("lets the owner and editor add, change and remove", async () => {
    for (const person of [w.owner, w.editor]) {
      const added = await person.client.from("places").insert(pin(w.trip.id)).select("id, created_by").single();
      expect(added.error).toBeNull();
      expect(added.data?.created_by).toBe(person.id);
      const id = added.data!.id;
      expect((await person.client.from("places").update({ title: "Orsay" }).eq("id", id).select()).data).toHaveLength(1);
      expect((await person.client.from("places").delete().eq("id", id).select()).data).toHaveLength(1);
    }
    expect(await titles(w.trip.id)).toEqual(["British Museum"]);
  });

  it("stops a viewer and a stranger from writing", async () => {
    for (const person of [w.viewer, w.stranger]) {
      expect((await person.client.from("places").insert(pin(w.trip.id))).error?.code).toBe(DENIED);
      await expectNoRows(person.client.from("places").update({ title: "Defaced" }).eq("id", w.placeId).select());
      await expectNoRows(person.client.from("places").delete().eq("id", w.placeId).select());
    }
    expect(await titles(w.trip.id)).toEqual(["British Museum"]);
  });

  it("keeps an editor of one trip out of another", async () => {
    expect((await w.editor.client.from("places").insert(pin(w.otherTrip.id))).error?.code).toBe(DENIED);
    await expectNoRows(w.editor.client.from("places").update({ title: "Defaced" }).eq("id", w.otherPlaceId).select());
    await expectNoRows(w.editor.client.from("places").delete().eq("id", w.otherPlaceId).select());
    expect(await titles(w.otherTrip.id)).toEqual(["Pantheon"]);
  });

  it("never lets a pin move to another trip or change its author", async () => {
    for (const change of [{ trip_id: w.otherTrip.id }, { created_by: w.stranger.id }]) {
      const { error } = await w.editor.client.from("places").update(change).eq("id", w.placeId);
      expect(error?.code).toBe(DENIED);
    }
  });

  it("rejects coordinates off the map and empty titles", async () => {
    for (const bad of [{ lat: 91 }, { lng: -181 }, { title: " " }]) {
      const { error } = await w.owner.client.from("places").insert({ ...pin(w.trip.id), ...bad });
      expect(error?.code).toBe("23514");
    }
  });
});
