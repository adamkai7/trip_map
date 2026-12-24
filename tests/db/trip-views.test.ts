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

describe("trip_views", () => {
  it("lets each member store their own map view", async () => {
    const payload = {
      trip_id: w.trip.id,
      center_lat: 48.85,
      center_lng: 2.35,
      zoom: 12,
      map_type: "roadmap",
    };
    expect((await w.owner.client.from("trip_views").upsert(payload)).error).toBeNull();
    expect((await w.viewer.client.from("trip_views").upsert({ ...payload, zoom: 10 })).error).toBeNull();

    const ownerRows = await rows(
      db,
      "select zoom from public.trip_views where trip_id = $1 and user_id = $2",
      [w.trip.id, w.owner.id],
    );
    const viewerRows = await rows(
      db,
      "select zoom from public.trip_views where trip_id = $1 and user_id = $2",
      [w.trip.id, w.viewer.id],
    );
    expect(Number(ownerRows[0].zoom)).toBe(12);
    expect(Number(viewerRows[0].zoom)).toBe(10);
  });

  it("blocks strangers and cross-user writes", async () => {
    const payload = {
      trip_id: w.trip.id,
      center_lat: 51.5,
      center_lng: -0.12,
      zoom: 11,
      map_type: "hybrid",
    };
    expect((await w.stranger.client.from("trip_views").upsert(payload)).error?.code).toBe(DENIED);
    await w.owner.client.from("trip_views").upsert(payload);
    await expectNoRows(
      w.editor.client
        .from("trip_views")
        .update({ zoom: 4 })
        .eq("trip_id", w.trip.id)
        .neq("user_id", w.editor.id)
        .select(),
    );
  });
});