import "server-only";

/** Server-only settings. Never import from client components. */
export const serverEnv = {
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? "",
  googlePlacesServerKey: process.env.GOOGLE_PLACES_SERVER_KEY ?? "",
  transitlandApiKey: process.env.TRANSITLAND_API_KEY ?? "",
  cronSecret: process.env.CRON_SECRET ?? "",
};