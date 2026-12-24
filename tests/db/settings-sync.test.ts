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

  it("leaves the database unchanged when no secret key is configured", async () => {
    await syncAccessListsFromEnv({
      ...env,
      SUPER_ADMIN_EMAIL: "boss@example.test",
      ALLOWED_OWNER_EMAILS: "one@example.test",
    });
    const skipped = await syncAccessListsFromEnv({ NEXT_PUBLIC_SUPABASE_URL: stack.API_URL });
    expect(skipped.status).toBe("skipped");
    expect((await lists()).superUser).toEqual(["boss@example.test"]);
  });

  it("reports an error when super or owner env is set but the secret key is missing", async () => {
    const result = await syncAccessListsFromEnv({
      NEXT_PUBLIC_SUPABASE_URL: stack.API_URL,
      SUPER_ADMIN_EMAIL: "boss@example.test",
    });
    expect(result.status).toBe("error");
    expect(result.message).toMatch(/SUPABASE_SECRET_KEY/i);
  });

  it("surfaces RPC failures instead of swallowing them", async () => {
    const result = await syncAccessListsFromEnv({
      ...env,
      SUPABASE_SECRET_KEY: "not-a-real-secret-key",
      SUPER_ADMIN_EMAIL: "boss@example.test",
    });
    expect(result.status).toBe("error");
    expect(result.message).toMatch(/access settings/i);
  });
});
