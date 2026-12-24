import type { SupabaseClient } from "@supabase/supabase-js";
import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { exportData } from "@/lib/backup";
import type { Database } from "@/lib/supabase/database.types";
import { connect } from "./helpers";
import { makeWorld, type World } from "./world";

let db: pg.Client;
let w: World;
beforeAll(async () => {
  db = await connect();
  w = await makeWorld(db);
});
afterAll(() => db.end());

const as = (client: SupabaseClient) => client as SupabaseClient<Database>;

describe("the backup download", () => {
  it("holds every trip, member and place for the super user, across pages", async () => {
    const backup = await exportData(as(w.superUser.client), 1);
    expect(backup.trips).toHaveLength(2);
    expect(backup.tripMembers).toHaveLength(4);
    expect(backup.places).toHaveLength(2);
  });

  it("would only ever hold what the caller may read", async () => {
    const backup = await exportData(as(w.stranger.client));
    expect([backup.trips, backup.tripMembers, backup.places]).toEqual([[], [], []]);
  });
});
