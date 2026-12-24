# trip_map

A private, map-first trip planner for one owner and the people they invite.
Sign in with Google, create trips, share them as editor or viewer.

Based on [TREK](https://github.com/liketrek/TREK). Licensed under AGPL-3.0; see `LICENSE` and `NOTICE.md`.

## Run locally

Needs Node 24 and Docker (for the local database).

```bash
npm ci
npm run db:start                 # prints the local URL and keys
cp .env.example .env.local       # fill in the Supabase values from the step above
npm run dev
```

## Hosted database

The schema is in `supabase/migrations`. On a new Supabase project you can either:

- paste each file into the SQL Editor and run it, in name order, or
- run `npx supabase link` and then `npx supabase db push`.

Pasting does not record a migration history. Before the first `db push` to a database
set up by pasting, tell Supabase which files are already there, or it will try to run
them again and fail:

```bash
npx supabase link
npx supabase migration repair --status applied --remote \
  20261224000100 20261224000200 20261224000300 20261224000400
```

To undo, run the scripts in `supabase/rollback`, newest first. They delete data.

## Check

```bash
npm run lint && npm run typecheck && npm test
npm run test:db                  # access rules, against the local database
npm run test:e2e
```
