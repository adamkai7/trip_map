// Runs once when a server instance starts, so changing SUPER_ADMIN_EMAIL or
// ALLOWED_OWNER_EMAILS takes effect after a redeploy.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { runAccessListSync } = await import("./lib/access-sync");
  const result = await runAccessListSync({ force: true });
  if (result.status === "error") {
    console.error(`[access-sync] Startup sync failed: ${result.message ?? "unknown error"}`);
  }
}