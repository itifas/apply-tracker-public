# Apply Tracker: web app

The Next.js app behind every version of Apply Tracker. See the [root README](../README.md) for setup, branches and releases.

## Two build modes

| Command | Output | Data |
|---|---|---|
| `npm run dev` / `npm run build` | Server version with API routes and login | PostgreSQL via Prisma |
| `npm run build:demo` | Static site in `out/`, used by the web demo and the desktop app | The visitor's browser storage, answered by `lib/demo/` |

## Backup and restore

Settings → Back up downloads `apply-tracker-backup-YYYY-MM-DD.json`: every application with its follow-up reminders nested inside, plus `format` and `version` fields. Ids and the owner aren't included. `lib/backup.ts` builds and checks the file and is shared by `app/api/backup` (server) and `lib/demo/api.ts` (web demo and desktop app), so a backup made in one version restores in the others.

Restore reads the whole file first (up to 5 MB and 5000 applications) and changes nothing if any part is invalid. After you confirm, it replaces the current user's applications and reminders in one database transaction with new ids; `finalStatus` is worked out again instead of read from the file.

## Structure

```text
app/          # pages, plus app/api/* route handlers for the server version
components/   # UI: layout, dashboard (route map), applications, feedback, legal
lib/          # status rules, reports, CSV, auth, demo data layer, theme palettes
services/     # calendar (.ics) export and email/calendar integration stubs
prisma/       # schema, migrations and seed
scripts/      # build-demo.mjs
types/        # shared TypeScript types
```

## Checks

```sh
npm run lint
npx tsc --noEmit
npm run build:demo
```
