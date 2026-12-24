import { execFileSync } from "node:child_process";

/** Settings of the local Supabase stack, for the app under test and the helpers. */
export function testEnvironment() {
  const output = execFileSync("npx", ["supabase", "status", "-o", "env"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const stack = Object.fromEntries(
    [...output.matchAll(/^([A-Z_]+)="(.*)"$/gm)].map((match) => [match[1], match[2]]),
  );
  for (const key of ["API_URL", "PUBLISHABLE_KEY", "SECRET_KEY", "DB_URL"]) {
    if (!stack[key]) throw new Error(`Start the local database first (npm run db:start): no ${key}`);
  }
  if (!/\/\/(127\.0\.0\.1|localhost)[:/]/.test(stack.API_URL)) {
    throw new Error("Browser tests only run against a local Supabase stack");
  }
  return {
    databaseUrl: stack.DB_URL,
    app: {
      NEXT_PUBLIC_SUPABASE_URL: stack.API_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: stack.PUBLISHABLE_KEY,
      SUPABASE_SECRET_KEY: stack.SECRET_KEY,
      NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "test-maps-key",
      NEXT_PUBLIC_GOOGLE_MAP_ID: "DEMO_MAP_ID",
      SUPER_ADMIN_EMAIL: "super@example.test",
      ALLOWED_OWNER_EMAILS: "owner@example.test",
      CRON_SECRET: "test-cron-secret",
      GOOGLE_PLACES_SERVER_KEY: "test-places-key",
    },
  };
}