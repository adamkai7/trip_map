# trip_map

Read `SPEC.md` first. It is the source of truth, with these changes the owner made
since: the repo is public, there is one super user, editors can edit everything inside
a trip, and everything must be free (Vercel Hobby and Supabase free).

## Working rules

- Build one phase at a time. Stop after each for my review.
- Check current library docs before using Google Maps or Supabase APIs. Do not use deprecated `google.maps.Marker` or the legacy Places API.
- Mobile-first. Check 390px, 820px and 1440px widths.
- Keep database changes in `supabase/migrations`.
- Test URL parsing (Vitest), access rules with two users, and one end-to-end path per phase (Playwright).
- Maintain a README with setup steps.

## Commands

```bash
npm run dev | lint | typecheck | test | test:db | test:e2e | build
npm run db:start     # local Supabase (needs Docker)
npm run db:reset     # re-apply supabase/migrations
npm run db:types     # regenerate src/lib/supabase/database.types.ts
```

## Security (public repo)

- Every new table: enable RLS, grant explicitly and add policies (including the super user)
  in the same migration, with a script in `supabase/rollback/` and negative tests.
- Never authorize from `user_metadata`. The secret key stays server-side.
- Never commit `.env*`, keys or real email addresses. Tests use `example.test`.
- Do not push schema to the hosted project, deploy, merge or spend without my approval.

## TREK

- `reference/` is a read-only, git-ignored TREK clone:
  `git clone --depth 1 --branch v5.3.0 https://github.com/liketrek/TREK reference/TREK`
- Head each file derived from it with
  `Derived from liketrek/TREK <path> @ b97d3b49, AGPL-3.0. Modified <date>.` and list it in `NOTICE.md`.
- Do not use TREK's name, logo or mascot.
