import type pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { connect } from "./helpers";
import { makeWorld, type World } from "./world";

let db: pg.Client;
let w: World;

beforeEach(async () => {
  db ??= await connect();
  w = await makeWorld(db);
});
afterAll(() => db.end());

const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hi" }] }] };

describe("notes", () => {
  it("saves a trip note through the RPC", async () => {
    const { data, error } = await w.owner.client.rpc("save_trip_note", {
      p_trip: w.trip.id,
      p_document: doc,
      p_expected_version: 0,
    });
    expect(error).toBeNull();
    expect(data).toMatchObject({ status: "ok", version: 1 });
  });

  it("rejects stale versions with a conflict payload", async () => {
    await w.owner.client.rpc("save_trip_note", {
      p_trip: w.trip.id,
      p_document: doc,
      p_expected_version: 0,
    });
    const { data } = await w.editor.client.rpc("save_trip_note", {
      p_trip: w.trip.id,
      p_document: { type: "doc", content: [] },
      p_expected_version: 0,
    });
    expect(data).toMatchObject({ status: "conflict", version: 1 });
  });

  it("blocks viewers and strangers from saving", async () => {
    for (const person of [w.viewer, w.stranger]) {
      const { error } = await person.client.rpc("save_trip_note", {
        p_trip: w.trip.id,
        p_document: doc,
        p_expected_version: 0,
      });
      expect(error).not.toBeNull();
    }
  });

  it("refuses direct note column updates", async () => {
    const { error } = await w.owner.client
      .from("trips")
      .update({ note_json: doc })
      .eq("id", w.trip.id);
    expect(error).not.toBeNull();
  });
});