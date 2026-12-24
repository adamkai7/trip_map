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

const members = () =>
  rows(db, "select email, role from public.trip_members where trip_id = $1 order by email", [w.trip.id]);

const startingMembers = [
  { email: "editor@example.test", role: "editor" },
  { email: "owner@example.test", role: "owner" },
  { email: "viewer@example.test", role: "viewer" },
];

describe("who can see the member list", () => {
  it("shows everyone to the owner and editors", async () => {
    for (const person of [w.owner, w.editor]) {
      const { data } = await person.client.from("trip_members").select("email, role").order("email");
      expect(data).toEqual(startingMembers);
    }
  });

  it("shows a viewer only their own row", async () => {
    const { data } = await w.viewer.client.from("trip_members").select("email, role");
    expect(data).toEqual([{ email: w.viewer.email, role: "viewer" }]);
  });
});

describe("sharing", () => {
  it("lets the owner invite, change a role and remove", async () => {
    const table = () => w.owner.client.from("trip_members");
    expect((await table().insert({ trip_id: w.trip.id, email: "new@example.test", role: "viewer" })).error).toBeNull();
    expect(
      (await table().update({ role: "editor" }).eq("email", "new@example.test").select()).data,
    ).toHaveLength(1);
    expect((await table().delete().eq("email", "new@example.test").select()).data).toHaveLength(1);
    expect(await members()).toEqual(startingMembers);
  });

  it("refuses an editor, a viewer, a stranger and another trip's owner", async () => {
    for (const person of [w.editor, w.viewer, w.stranger, w.otherOwner]) {
      const invited = await person.client
        .from("trip_members")
        .insert({ trip_id: w.trip.id, email: "friend@example.test", role: "editor" });
      expect(invited.error?.code).toBe(DENIED);
      await expectNoRows(
        person.client.from("trip_members").update({ role: "viewer" }).eq("trip_id", w.trip.id).select(),
      );
      await expectNoRows(person.client.from("trip_members").delete().eq("trip_id", w.trip.id).select());
    }
    expect(await members()).toEqual(startingMembers);
  });

  it("stops a viewer promoting themself", async () => {
    await expectNoRows(
      w.viewer.client.from("trip_members").update({ role: "editor" }).eq("email", w.viewer.email).select(),
    );
    expect(await members()).toEqual(startingMembers);
  });

  it("never lets the owner row be added, changed or removed", async () => {
    for (const person of [w.owner, w.superUser]) {
      const second = await person.client
        .from("trip_members")
        .insert({ trip_id: w.trip.id, email: "second@example.test", role: "owner" });
      expect(second.error).not.toBeNull();
      const promoted = await person.client
        .from("trip_members")
        .update({ role: "owner" })
        .eq("trip_id", w.trip.id)
        .eq("email", w.editor.email)
        .select();
      expect(promoted.error).not.toBeNull();
      await expectNoRows(
        person.client.from("trip_members").update({ role: "viewer" }).eq("email", w.owner.email).select(),
      );
      await expectNoRows(person.client.from("trip_members").delete().eq("email", w.owner.email).select());
    }
    expect(await members()).toEqual(startingMembers);
  });

  it("never lets an invitation's email or trip be rewritten", async () => {
    for (const change of [{ email: "swap@example.test" }, { trip_id: w.otherTrip.id }]) {
      const { error } = await w.owner.client.from("trip_members").update(change).eq("email", w.editor.email);
      expect(error?.code).toBe(DENIED);
    }
  });

  it("rejects addresses that are not lowercase", async () => {
    const { error } = await w.owner.client
      .from("trip_members")
      .insert({ trip_id: w.trip.id, email: "Upper@example.test", role: "viewer" });
    expect(error?.code).toBe("23514");
  });
});
