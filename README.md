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

## Check

```bash
npm run lint && npm run typecheck && npm test
npm run test:db                  # access rules, against the local database
npm run test:e2e
```
