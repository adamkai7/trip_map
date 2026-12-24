import type pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { connect, DENIED, expectNoRows } from "./helpers";
import { makeWorld, type World } from "./world";

let db: pg.Client;
let w: World;

beforeEach(async () => {
  db ??= await connect();
  w = await makeWorld(db);
});
afterAll(() => db.end());

const row = (tripId: string, placeId: string) => ({
  trip_id: tripId,
  place_id: placeId,
  storage_path: `${tripId}/demo.jpg`,
  thumb_path: `${tripId}/thumb_demo.jpg`,
  byte_size: 1200,
  width: 400,
  height: 300,
});

describe("media", () => {
  it("lets editors insert and viewers only read", async () => {
    const inserted = await w.editor.client
      .from("media")
      .insert(row(w.trip.id, w.placeId))
      .select("id")
      .single();
    expect(inserted.error).toBeNull();
    const { data } = await w.viewer.client.from("media").select("id");
    expect(data?.length).toBe(1);
  });

  it("blocks strangers and cross-trip writers", async () => {
    expect((await w.stranger.client.from("media").insert(row(w.trip.id, w.placeId))).error?.code).toBe(
      DENIED,
    );
    expect(
      (await w.editor.client.from("media").insert(row(w.otherTrip.id, w.otherPlaceId))).error?.code,
    ).toBe(DENIED);
  });

  it("allows setting cover_media_id on the owning trip", async () => {
    const inserted = await w.owner.client
      .from("media")
      .insert(row(w.trip.id, w.placeId))
      .select("id")
      .single();
    const id = inserted.data!.id;
    expect(
      (await w.owner.client.from("trips").update({ cover_media_id: id }).eq("id", w.trip.id).select())
        .error,
    ).toBeNull();
    await expectNoRows(
      w.editor.client.from("trips").update({ cover_media_id: id }).eq("id", w.otherTrip.id).select(),
    );
  });
});