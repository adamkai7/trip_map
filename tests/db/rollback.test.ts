import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connect, resetData, rows } from "./helpers";

const migrationsDir = join(process.cwd(), "supabase", "migrations");
const rollbackDir = join(process.cwd(), "supabase", "rollback");
const migrations = readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

let db: pg.Client;
beforeAll(async () => {
  db = await connect();
  await resetData(db);
});
afterAll(() => db.end());

const ourObjects = () =>
  rows(
    db,
    `select n.nspname || '.' || c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in ('public', 'private') and c.relkind in ('r', 'p', 'v')
     union all
     select n.nspname || '.' || p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private')
     order by 1`,
  );

async function run(path: string) {
  await db.query(readFileSync(path, "utf8"));
}

describe("rollback", () => {
  it("has one reverse script for every migration", () => {
    expect(readdirSync(rollbackDir).sort()).toEqual(migrations.map((file) => file.replace(/\.sql$/, ".down.sql")));
  });

  it("removes everything, and the migrations apply again", async () => {
    const before = await ourObjects();
    expect(before.length).toBeGreaterThan(0);

    for (const file of [...migrations].reverse()) {
      await run(join(rollbackDir, file.replace(/\.sql$/, ".down.sql")));
    }
    expect(await ourObjects()).toEqual([]);

    for (const file of migrations) {
      await run(join(migrationsDir, file));
    }
    expect(await ourObjects()).toEqual(before);
    await db.query("notify pgrst, 'reload schema'");
  });
});
