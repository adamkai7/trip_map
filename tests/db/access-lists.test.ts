import type pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, anonClient, connect, DENIED, expectNoRows, rows, setAccessLists, signUp, type Person } from "./helpers";
import { makeWorld, SUPER, type World } from "./world";

let db: pg.Client;
let w: World;

beforeEach(async () => {
  db ??= await connect();
  w = await makeWorld(db);
});
afterAll(() => db.end());

const canCreate = async (person: Person) => {
  const { error } = await person.client.from("trips").insert({ name: "Attempt" });
  if (error && error.code !== DENIED) throw error;
  return !error;
};

describe("creating trips", () => {
  it("is for allowlisted addresses and the super user only", async () => {
    expect(await canCreate(w.owner)).toBe(true);
    expect(await canCreate(w.superUser)).toBe(true);
    expect(await canCreate(w.editor)).toBe(false);
    expect(await canCreate(w.stranger)).toBe(false);
  });

  it("ignores capitals and spaces in the settings", async () => {
    await setAccessLists("", ["  Stranger@Example.TEST "]);
    expect(await canCreate(w.stranger)).toBe(true);
  });

  it("reports what each person may do", async () => {
    for (const [person, expected] of [
      [w.superUser, { is_super: true, can_create_trips: true }],
      [w.owner, { is_super: false, can_create_trips: true }],
      [w.stranger, { is_super: false, can_create_trips: false }],
    ] as const) {
      const { data } = await person.client.rpc("my_access");
      expect(data).toEqual([expected]);
    }
  });
});

describe("only a verified Google address counts", () => {
  async function expectNothing(person: Person) {
    expect(await canCreate(person)).toBe(false);
    for (const table of ["trips", "trip_members", "places"]) {
      expect((await person.client.from(table).select("*")).data).toEqual([]);
    }
  }

  // Each runs with the address both allowlisted and invited.
  async function prepare() {
    await db.query("delete from auth.users where email = 'editor@example.test'");
    await setAccessLists(SUPER, ["editor@example.test"]);
  }

  it("gives nothing to a password account with no Google identity", async () => {
    await prepare();
    await expectNothing(await signUp(db, "editor@example.test", { identity: "none" }));
  });

  it("gives nothing to an unverified Google identity", async () => {
    await prepare();
    await expectNothing(await signUp(db, "editor@example.test", { identity: "google-unverified" }));
  });

  it("ignores what a user writes into their own metadata", async () => {
    const forger = await signUp(db, "forger@example.test", {
      identity: "none",
      metadata: { email: SUPER, email_verified: true },
    });
    await forger.client.auth.updateUser({ data: { email: "owner@example.test", email_verified: true } });
    await forger.client.auth.refreshSession();
    await expectNothing(forger);
  });
});

describe("the super user", () => {
  it("reads and changes any trip, its members and places", async () => {
    const s = w.superUser.client;
    expect((await s.from("trips").select("id")).data).toHaveLength(2);
    expect((await s.from("trip_members").select("email")).data).toHaveLength(4);
    expect((await s.from("places").select("id")).data).toHaveLength(2);
    expect((await s.from("trips").update({ name: "Fixed" }).eq("id", w.trip.id).select()).data).toHaveLength(1);
    expect(
      (await s.from("trip_members").insert({ trip_id: w.trip.id, email: "added@example.test", role: "viewer" })).error,
    ).toBeNull();
    expect((await s.from("places").update({ title: "Renamed" }).eq("id", w.placeId).select()).data).toHaveLength(1);
    expect((await s.from("trips").delete().eq("id", w.trip.id).select()).data).toHaveLength(1);
    expect((await s.rpc("my_trip_role", { p_trip: w.otherTrip.id })).data).toBe("owner");
  });

  it("loses that power as soon as the setting is cleared", async () => {
    await setAccessLists("", []);
    expect((await w.superUser.client.from("trips").select("id")).data).toEqual([]);
    await expectNoRows(w.superUser.client.from("trips").delete().eq("id", w.trip.id).select());
    expect(await rows(db, "select 1 from public.trips")).toHaveLength(2);
  });

  it("needs a verified Google identity too", async () => {
    await db.query("delete from auth.users where email = $1", [SUPER]);
    const fake = await signUp(db, SUPER, { identity: "google-unverified" });
    expect((await fake.client.from("trips").select("id")).data).toEqual([]);
  });

  it("is only ever one address", async () => {
    await setAccessLists("second@example.test", []);
    expect(await rows(db, "select email from private.super_user")).toEqual([{ email: "second@example.test" }]);
    await expect(db.query("insert into private.super_user (email) values ('third@example.test')")).rejects.toThrow();
  });
});

describe("the lists themselves", () => {
  it("cannot be written or read by any signed-in or signed-out person", async () => {
    for (const client of [w.superUser.client, w.owner.client, w.stranger.client, anonClient()]) {
      const set = await client.rpc("set_access_lists", { p_super: "stranger@example.test", p_owners: [] });
      expect(set.error).not.toBeNull();
      expect((await client.rpc("ping")).error).not.toBeNull();
      for (const table of ["super_user", "owner_allowlist"]) {
        expect((await client.schema("private").from(table).select("*")).error).not.toBeNull();
        expect((await client.from(table).select("*")).error).not.toBeNull();
      }
    }
    expect(await rows(db, "select email from private.super_user")).toEqual([{ email: SUPER }]);
  });

  it("can be kept awake and replaced by the server", async () => {
    expect((await admin.rpc("ping")).data).toBe(1);
  });
});
