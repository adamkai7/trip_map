import type pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { anonClient, connect, DENIED, expectNoRows, invite, rows, signUp } from "./helpers";
import { makeWorld, type World } from "./world";

let db: pg.Client;
let w: World;

beforeEach(async () => {
  db ??= await connect();
  w = await makeWorld(db);
});
afterAll(() => db.end());

const tripName = async (id: string) => (await rows(db, "select name from public.trips where id = $1", [id]))[0]?.name;

describe("reading trips", () => {
  it("shows a trip to its owner, editor and viewer only", async () => {
    for (const person of [w.owner, w.editor, w.viewer]) {
      const { data, error } = await person.client.from("trips").select("id");
      expect(error).toBeNull();
      expect(data).toEqual([{ id: w.trip.id }]);
    }
  });

  it("shows nothing to an uninvited account", async () => {
    for (const table of ["trips", "trip_members", "places"]) {
      const { data, error } = await w.stranger.client.from(table).select("*");
      expect(error).toBeNull();
      expect(data).toEqual([]);
    }
  });

  it("refuses a signed-out visitor outright", async () => {
    for (const table of ["trips", "trip_members", "places"]) {
      const { error } = await anonClient().from(table).select("*");
      expect(error?.code).toBe(DENIED);
    }
    for (const call of ["my_access", "ping"]) {
      const { error } = await anonClient().rpc(call);
      expect(error).not.toBeNull();
    }
  });

  it("opens an invitation made before the person ever signed in", async () => {
    await invite(w.owner, w.trip.id, "later@example.test", "viewer");
    const later = await signUp(db, "later@example.test");
    const { data } = await later.client.from("trips").select("id");
    expect(data).toEqual([{ id: w.trip.id }]);
  });

  it("matches a Google address regardless of its capitals", async () => {
    await invite(w.owner, w.trip.id, "mixed.case@example.test", "viewer");
    const mixed = await signUp(db, "Mixed.Case@example.test");
    const { data } = await mixed.client.from("trips").select("id");
    expect(data).toEqual([{ id: w.trip.id }]);
  });

  it("closes on the next request once a member is removed", async () => {
    await w.owner.client.from("trip_members").delete().eq("trip_id", w.trip.id).eq("email", w.editor.email);
    expect((await w.editor.client.from("trips").select("id")).data).toEqual([]);
    expect((await w.editor.client.from("places").select("id")).data).toEqual([]);
  });
});

describe("writing trips", () => {
  it("creates a trip for its creator and lists them as owner", async () => {
    const { data, error } = await w.owner.client.from("trips").insert({ name: "Berlin" }).select().single();
    expect(error).toBeNull();
    expect(data).toMatchObject({ name: "Berlin", status: "dreaming", owner_id: w.owner.id });
    expect(await rows(db, "select email, role from public.trip_members where trip_id = $1", [data.id])).toEqual([
      { email: w.owner.email, role: "owner" },
    ]);
  });

  it("lets the owner and editor rename, date and change status", async () => {
    for (const [person, name] of [
      [w.owner, "By owner"],
      [w.editor, "By editor"],
    ] as const) {
      const { data, error } = await person.client
        .from("trips")
        .update({ name, status: "booked", start_date: "2027-05-01", end_date: "2027-05-09" })
        .eq("id", w.trip.id)
        .select("id");
      expect(error).toBeNull();
      expect(data).toHaveLength(1);
      expect(await tripName(w.trip.id)).toBe(name);
    }
  });

  it("stops a viewer, a stranger and another trip's owner from changing it", async () => {
    for (const person of [w.viewer, w.stranger, w.otherOwner]) {
      await expectNoRows(person.client.from("trips").update({ name: "Hijacked" }).eq("id", w.trip.id).select());
      await expectNoRows(person.client.from("trips").delete().eq("id", w.trip.id).select());
    }
    expect(await tripName(w.trip.id)).toBe("London and Paris");
  });

  it("stops an editor from deleting it", async () => {
    await expectNoRows(w.editor.client.from("trips").delete().eq("id", w.trip.id).select());
    expect(await tripName(w.trip.id)).toBe("London and Paris");
  });

  it("lets nobody change who owns a trip", async () => {
    for (const person of [w.owner, w.editor, w.superUser]) {
      const { error } = await person.client.from("trips").update({ owner_id: w.editor.id }).eq("id", w.trip.id);
      expect(error?.code).toBe(DENIED);
    }
    const [row] = await rows(db, "select owner_id from public.trips where id = $1", [w.trip.id]);
    expect(row.owner_id).toBe(w.owner.id);
  });

  it("lets nobody create a trip in someone else's name", async () => {
    const { error } = await w.owner.client.from("trips").insert({ name: "Planted", owner_id: w.stranger.id });
    expect(error?.code).toBe(DENIED);
  });

  it("deletes the members and places with the trip", async () => {
    const { data } = await w.owner.client.from("trips").delete().eq("id", w.trip.id).select("id");
    expect(data).toHaveLength(1);
    expect(await rows(db, "select 1 from public.trip_members where trip_id = $1", [w.trip.id])).toEqual([]);
    expect(await rows(db, "select 1 from public.places where trip_id = $1", [w.trip.id])).toEqual([]);
  });

  it("rejects a blank name, an unknown status and an end before the start", async () => {
    const rejected: Record<string, string>[] = [
      { name: "   " },
      { name: "x".repeat(121) },
      { name: "ok", status: "cancelled" },
      { name: "ok", start_date: "2027-05-09", end_date: "2027-05-01" },
    ];
    for (const bad of rejected) {
      const { error } = await w.owner.client.from("trips").insert(bad);
      expect(error?.code).toBe("23514");
    }
  });
});
