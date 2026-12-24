// Runs once when a server instance starts, so changing SUPER_ADMIN_EMAIL or
// ALLOWED_OWNER_EMAILS takes effect after a redeploy.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { syncAccessListsFromEnv } = await import("./lib/access-sync");
  await syncAccessListsFromEnv();
}
