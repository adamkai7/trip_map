export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl flex-1 px-4 py-10 prose prose-neutral dark:prose-invert">
      <h1>Privacy</h1>
      <p>
        Trip data is stored in Supabase and is visible only to people invited to each trip. Trip Map uses Google
        sign-in and Google Maps; Google&apos;s privacy policies apply to those services.
      </p>
      <p>
        Location is used only when you press &quot;Show my location&quot; on the map; it is not stored on our servers.
      </p>
    </main>
  );
}