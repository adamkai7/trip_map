import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { syncAccessListsFromEnv } from "@/lib/access-sync";
import { connect, resetData, rows, stack } from "./helpers";

let db: pg.Client;
beforeAll(async () => {
  db = await connect();
  await resetData(db);
});
afterAll(() => db.end());

const lists = async () => ({
  superUser: (await rows(db, "select email from private.super_user")).map((row) => row.email),
  owners: (await rows(db, "select email from private.owner_allowlist order by email")).map((row) => row.email),
});

const env = { NEXT_PUBLIC_SUPABASE_URL: stack.API_URL, SUPABASE_SECRET_KEY: stack.SECRET_KEY };

describe("copying the server's settings into the database", () => {
  it("writes them, then removes whatever is no longer set", async () => {
    await syncAccessListsFromEnv({
      ...env,
      SUPER_ADMIN_EMAIL: "Boss@example.test",
      ALLOWED_OWNER_EMAILS: "one@example.test,two@example.test",
    });
    expect(await lists()).toEqual({
      superUser: ["boss@example.test"],
      owners: ["one@example.test", "two@example.test"],
    });

    await syncAccessListsFromEnv(env);
    expect(await lists()).toEqual({ superUser: [], owners: [] });
  });

  it("does nothing without a secret key", async () => {
    await syncAccessListsFromEnv({ ...env, SUPER_ADMIN_EMAIL: "boss@example.test" });
    await syncAccessListsFromEnv({ NEXT_PUBLIC_SUPABASE_URL: stack.API_URL });
    expect((await lists()).superUser).toEqual(["boss@example.test"]);
  });
});
