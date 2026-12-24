import type pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { anonClient, connect, DENIED, rows, setAccessLists } from "./helpers";
import { makeWorld, SUPER, type World } from "./world";

let db: pg.Client;
let w: World;

beforeEach(async () => {
  db ??= await connect();
  w = await makeWorld(db);
});
afterAll(() => db.end());

const tripCount = async () => (await rows(db, "select count(*)::int as n from public.trips"))[0].n;

describe("duplicating a trip", () => {
  it("copies its name, dates and places, but not its members", async () => {
    await w.owner.client
      .from("trips")
      .update({ status: "booked", start_date: "2027-05-01", end_date: "2027-05-09" })
      .eq("id", w.trip.id);

    const { data: copyId, error } = await w.owner.client.rpc("duplicate_trip", {
      p_trip: w.trip.id,
      p_name: "London and Paris (copy)",
    });
    expect(error).toBeNull();

    const [copy] = await rows(
      db,
      "select name, status, start_date::text, end_date::text, owner_id from public.trips where id = $1",
      [copyId],
    );
    expect(copy).toEqual({
      name: "London and Paris (copy)",
      status: "dreaming",
      start_date: "2027-05-01",
      end_date: "2027-05-09",
      owner_id: w.owner.id,
    });
    expect(await rows(db, "select title from public.places where trip_id = $1", [copyId])).toEqual([
      { title: "British Museum" },
    ]);
    expect(await rows(db, "select email, role from public.trip_members where trip_id = $1", [copyId])).toEqual([
      { email: w.owner.email, role: "owner" },
    ]);
  });

  it("is refused to editors, viewers, strangers and signed-out visitors", async () => {
    for (const client of [w.editor.client, w.viewer.client, w.stranger.client, anonClient()]) {
      const { error } = await client.rpc("duplicate_trip", { p_trip: w.trip.id, p_name: "Stolen" });
      expect(error?.code).toBe(DENIED);
    }
    expect(await tripCount()).toBe(2);
  });

  it("is refused to an owner who may no longer create trips", async () => {
    await setAccessLists(SUPER, []);
    const { error } = await w.owner.client.rpc("duplicate_trip", { p_trip: w.trip.id, p_name: "Copy" });
    expect(error?.code).toBe(DENIED);
    expect(await tripCount()).toBe(2);
  });

  it("lets the super user copy anyone's trip", async () => {
    const { data, error } = await w.superUser.client.rpc("duplicate_trip", { p_trip: w.trip.id, p_name: "Copy" });
    expect(error).toBeNull();
    const [copy] = await rows(db, "select owner_id from public.trips where id = $1", [data]);
    expect(copy.owner_id).toBe(w.superUser.id);
  });
});
