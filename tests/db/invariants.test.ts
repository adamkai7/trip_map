import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connect, rows } from "./helpers";

let db: pg.Client;
beforeAll(async () => {
  db = await connect();
});
afterAll(() => db.end());

describe("schema-wide safety", () => {
  it("has row-level security on every table in public and private", async () => {
    const unprotected = await rows(
      db,
      `select n.nspname || '.' || c.relname as name
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname in ('public', 'private') and c.relkind in ('r', 'p') and not c.relrowsecurity`,
    );
    expect(unprotected).toEqual([]);
  });

  it("gives signed-out visitors no table or column privileges", async () => {
    const granted = await rows(
      db,
      `select table_name, privilege_type from information_schema.role_table_grants
       where grantee = 'anon' and table_schema in ('public', 'private')
       union
       select table_name, privilege_type from information_schema.column_privileges
       where grantee = 'anon' and table_schema in ('public', 'private')`,
    );
    expect(granted).toEqual([]);
  });

  it("lets signed-out visitors run none of our functions", async () => {
    const callable = await rows(
      db,
      `select n.nspname || '.' || p.proname as name
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute')`,
    );
    expect(callable).toEqual([]);
  });

  it("pins search_path on every function of ours", async () => {
    const loose = await rows(
      db,
      `select n.nspname || '.' || p.proname as name
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private')
         and not coalesce(p.proconfig::text, '') like '%search_path%'`,
    );
    expect(loose).toEqual([]);
  });

  it("has only the private media bucket", async () => {
    expect(await rows(db, "select id, public from storage.buckets order by id")).toEqual([
      { id: "media", public: false },
    ]);
  });

  it("does not expose new tables to the API on its own", async () => {
    await db.query("begin");
    await db.query("create table public.probe (id int)");
    const granted = await rows(
      db,
      `select grantee from information_schema.role_table_grants
       where table_name = 'probe' and grantee in ('anon', 'authenticated')`,
    );
    await db.query("rollback");
    expect(granted).toEqual([]);
  });
});
