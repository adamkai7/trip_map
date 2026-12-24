# Trip Map: Build Spec

## 1. Goal
A private, map-first trip planner: Google Maps plus saved places, personal notes, photos, video embeds, a trip calendar and expense splitting. One plan per trip, shareable with invited people. Works on phone, tablet and computer. First use: Europe.

**Reusing TREK** (github.com/liketrek/TREK, AGPL-3.0): copying its UI, styles and logic is allowed and encouraged.
- Start from TREK's client components and theme, and its expense logic, adapting them to the stack below. Clone it into a git-ignored `reference/` folder.
- License this project AGPL-3.0. Keep TREK's copyright notices, and note which files came from it and were changed.
- README: "Based on TREK" with a link.
- Add a "Source" link for signed-in users that downloads the deployed version's source (no secrets). The license requires offering it to people who use a modified version over the web.
- Do not use TREK's name or logo for this site.

**Out of scope:** email or inbox access of any kind, in-app routing, departure times, fare or flight search, day optimizer, offline maps, live co-typing, AI features, packing lists.

There is no separate booking system: a booking is a calendar entry with notes and attachments.

## 2. Stack
| Need | Choice |
|---|---|
| App | Next.js (App Router, latest stable), TypeScript strict |
| UI | Tailwind CSS, shadcn/ui, lucide-react, `vaul` (phone bottom sheet), `react-resizable-panels` |
| Map | `@vis.gl/react-google-maps`; Maps JavaScript API; Places API (New) |
| Transit lines | Transitland v2 route vector tiles, drawn with `deck.gl` (`@deck.gl/google-maps`, `MVTLayer`) |
| Backend | Supabase: Postgres, Auth, Storage, Realtime (`@supabase/supabase-js`, `@supabase/ssr`) |
| Data | TanStack Query, Zod |
| Notes | Tiptap |
| Calendar | FullCalendar (free MIT plugins only), `date-fns`, `ical-generator` |
| Exchange rates | Frankfurter API (no key) |
| Images | `browser-image-compression`, `heic-to` |
| Tests | Vitest, Playwright |
| Hosting | Vercel, from a private GitHub repo |

## 3. Layout
```
Desktop (>=1024px)
┌ [Trip ▾] [Search places]                      [Share] ┐
│ MAP ~65%                          │ PANEL ~35%        │
│ [Satellite | Road] [Lines ▾]    │ Tabs: Notes,      │
│ pins                              │ Places, Calendar, │
│                                   │ Expenses          │
└───────────────────────────────────┴───────────────────┘
Selecting a pin shows the place in the panel.
Calendar and Expenses can expand to full width, with a button back to the map.

Tablet: panel collapsible. Phone: full-screen map, panel as a bottom sheet.
```

**Visual style (match TREK's look and color scheme)**
- Neutral monochrome: white or light gray surfaces, near-black primary buttons. Color comes from photos, the map, transit lines and category dots.
- Large rounded cards, soft shadows, pill-shaped segmented tabs, translucent floating panels over the map.
- Geometric sans-serif (such as Poppins) with bold, large trip titles. Full-width cover photo per trip.
- Light and dark mode. Own name and logo (not TREK's).

## 4. Access
- Sign in with Google (Supabase Auth). No GitHub account needed.
- Only emails listed in `ALLOWED_OWNER_EMAILS` can create trips. Enforce this on the server and in the database.
- The owner invites by email with role `editor` or `viewer`, then copies the trip link. The app sends no email.
- A trip opens only if the signed-in, verified email is a member. Everyone else sees "No access" and the map does not load.
- The owner can change roles and remove people.

## 5. Requirements

### Phase 1: Sign-in, trips, sharing
- **T1** Create, rename, duplicate and delete trips (delete asks for confirmation).
- **T2** Trip status: `dreaming`, `planning`, `booked`. Optional start and end dates.
- **T3** Trip switcher, plus an "All trips" map showing every accessible pin, colored by trip.
- **T4** Share dialog as described in section 4.
- **T5** "Source" download link for signed-in users (see section 1).

*Done when:* an invited editor can edit, a viewer cannot write even by calling the database directly, and an uninvited account can read nothing.

### Phase 2: Map and saved places
- **M1** Pan and zoom like Google Maps. Remember each trip's last center, zoom and map type.
- **M2** Search with Places autocomplete (session tokens), biased to the visible area.
- **M0** Before building the overlay, check that Transitland covers the lines needed (London Underground, National Rail and the other countries on the trip). Report gaps.
- **M3** Default to satellite with labels (`hybrid`). Offer roadmap as an option.
- **M4** Custom transit overlay, on by default. Do not use `google.maps.TransitLayer`, which cannot hide individual lines.
  - Toggle by mode (rail, metro/tube, tram, bus, ferry), by operator and by single line, using `route_type` and `operator_name`.
  - Clicking a line shows its name and operator, with "Hide" and "Show only this".
  - A "Hidden" list restores lines. "Show all" resets.
  - Defaults by zoom: rail at country level, metro and tram at city level, buses off.
  - Use the agency's line colors with a white outline so they read over satellite imagery.
  - Credit Transitland with a link to https://www.transit.land/terms.
  - Keep the API key server-side: fetch tiles through an authenticated, cached route.
  - Save the choices per trip.
- **M5** Save from a search result, by tapping a point of interest, or by long-press/right-click to drop a custom pin.
- **M6** Each place has an editable title, category (sight, food, stay, station, other), color and "visited" flag.
- **M7** Places tab: list, filter by category, click to fly to the pin.
- **M8** "Show my location" button. Ask permission only when pressed.
- **M9** "Directions" button that opens Google Maps: `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG&destination_place_id=ID&travelmode=transit` (omit the ID for custom pins).

*Done when:* a saved place survives reload, appears for a second member without refreshing, and in London you can hide a single Underground line or all buses, and it stays hidden after reload.

### Phase 3: Notes, photos, video
- **N1** One rich-text note per trip and one per place: headings, lists, checklists, links.
- **N2** Autosave. If someone else saved first, offer "keep mine" or "keep theirs". Never overwrite silently.
- **N3** New trip notes start with a "Getting around" section linking Trainline, DB, SNCF Connect, Trenitalia, Renfe and FlixBus (editable).
- **P1** Upload several photos per place, from camera or library. Convert HEIC, resize to 2000px max, strip location metadata.
- **P2** Gallery with captions, full-screen view and delete.
- **V1** Pasting a YouTube (including Shorts), Instagram (post or reel) or TikTok link into a note or place creates an embed.
- **V2** Build embeds only from a validated URL and ID. Never render pasted HTML. Instagram: blockquote plus `embed.js`, then `instgrm.Embeds.process()`. YouTube: `youtube-nocookie.com`.
- **V3** If an embed fails (private or deleted post), show a plain link card.
- **A1** Installable as a PWA (manifest and icons).

*Done when:* an iPhone photo uploads and displays on desktop, and a public reel plays in both a place and a trip note.

### Phase 4: Calendar and bookings
- **C1** Calendar tab on the main page with month, day and list views. Opens on the trip's dates.
- **C2** Entry: title, start, end, time zone, type (activity, stay, transport), optional linked place, "booked" checkbox, note (confirmation number, links).
- **C3** Attach PDFs or images to an entry (tickets, confirmations), 10 MB each.
- **C4** Selecting a day shows only that day's places on the map, numbered in time order, with a clear-filter button.
- **C5** Optional "book by" and "free cancellation until" dates, shown on the calendar.
- **C6** Store times with an IANA time zone and display the local time of the event.
- **C7** Download the trip as an `.ics` file.

*Done when:* London and Paris entries show correct local times on a laptop set to US time, picking a day filters the pins, and the `.ics` file imports into Google Calendar.

### Phase 5: Expenses
- **E1** Travelers per trip: a name, optionally linked to a member. No login needed.
- **E2** Expense: title, amount, currency, date, category, one or more payers, equal or custom split, optional linked calendar entry.
- **E3** Each trip has a base currency. Fetch the rate when saving, freeze it, and allow editing it.
- **E4** Store money as integer minor units. Distribute rounding remainders consistently.
- **E5** Show balances and suggested settle-up payments. Record settlements.
- **E6** Totals by category and traveler. CSV export.

*Done when:* tests show that balances always sum to zero, including uneven splits and mixed currencies.

**Viewer role:** viewers see calendar titles and times, but not entry notes, attachments or expenses. Enforce this with Row-Level Security.

## 6. Data model
- `trips`: id, name, status, start_date, end_date, owner_id, center_lat, center_lng, zoom, map_type, transit_prefs (json), note_json, note_version
- `trip_members`: trip_id, email (lowercase), role (`owner` | `editor` | `viewer`)
- `places`: id, trip_id, google_place_id (nullable), title, lat, lng, coords_cached_at, category, color, visited, note_json, note_version, created_by
- `entries`: id, trip_id, place_id (nullable), title, type, starts_at, ends_at, time_zone
- `entry_details`: entry_id, booked, note_json, note_version, book_by, cancel_by (hidden from viewers)
- `travelers`: id, trip_id, name, member_email (nullable)
- `expenses`: id, trip_id, entry_id (nullable), title, amount_minor, currency, fx_rate, spent_on, category
- `expense_payers`, `expense_shares`: expense_id, traveler_id, amount_minor
- `settlements`: id, trip_id, from_traveler, to_traveler, amount_minor, settled_on
- `trips` also needs `base_currency`
- `media`: id, trip_id, place_id (nullable), entry_id (nullable), kind (`photo` | `video` | `file`), storage_path, url, provider, caption, created_by

## 7. Security
- The GitHub repo stays private. Host on Vercel, not GitHub Pages.
- Keep the site out of search engines (`X-Robots-Tag: noindex` header).
- Signed-out visitors see only a sign-in page: no trip names or data, including in page titles and link previews.
- Row-Level Security on every table and on the private storage bucket. Serve photos with signed URLs.
- Supabase secret key is server-only. Never commit `.env*`.
- Restrict the Google browser key by HTTP referrer and by API.

## 8. Google Maps rules and cost
- Keep `google_place_id` as the reference. For Google places, refresh lat/lng when older than 30 days (Google's caching limit). Coordinates of custom pins are the user's own and can be kept.
- Do not store Google ratings, hours, reviews or photos.
- Show Places data only on a Google map, with attribution intact.
- Request the minimum field mask.
- Advanced markers need a Map ID.

## 9. Setup (done by me, not the coding agent)
1. Google Cloud: enable billing, Maps JavaScript API and Places API (New). Create a key and Map ID. Set daily quota caps and a budget alert.
2. Supabase: create a project and enable Google sign-in (needs a Google OAuth client).
3. Vercel: import the private repo and add the variables. Add the site URL to the key's referrers and Supabase redirect URLs.
4. Note: free Supabase projects pause after about a week without activity. Restore from the dashboard before a trip.

Also create a Transitland account and a free Explorer API key (non-commercial use).

`.env.example`: `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAP_ID`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `TRANSITLAND_API_KEY`, `ALLOWED_OWNER_EMAILS`

## 10. Working rules (copy into AGENTS.md)
- Build one phase at a time. Stop after each for my review.
- Check current library docs before using Google Maps or Supabase APIs. Do not use deprecated `google.maps.Marker` or the legacy Places API.
- Mobile-first. Check 390px, 820px and 1440px widths.
- Keep database changes in `supabase/migrations`.
- Test URL parsing (Vitest), access rules with two users, and one end-to-end path per phase (Playwright).
- Maintain a README with setup steps.

## 11. Later (do not build yet)
A "Today" screen with the next booking and its ticket, place votes and comments, AI receipt reading, an MCP server, route options with next departures, time-vs-cost ranking, day optimizer with locked stops, import of Google Maps saved lists, offline viewing, live co-editing, flight prices.
