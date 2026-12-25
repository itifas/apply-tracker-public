# Apply Tracker: web app

The Next.js app behind every version of Apply Tracker. See the [root README](../README.md) for setup, branches and releases.

## Two build modes

| Command | Output | Data |
|---|---|---|
| `npm run dev` / `npm run build` | Server version with API routes and login | PostgreSQL via Prisma |
| `npm run build:demo` | Static site in `out/`, used by the web demo and the desktop app | The visitor's browser storage, answered by `lib/demo/` |

## Backup and restore

Settings → Back up downloads `apply-tracker-backup-YYYY-MM-DD.json`: every application with its follow-ups and step changes nested inside, plus `format` and `version` fields. Ids and the owner aren't included. `lib/backup.ts` builds and checks the file and is shared by `app/api/backup` (server) and `lib/demo/api.ts` (web demo and desktop app), so a backup made in one version restores in the others.

Restore reads the whole file first (up to 50 MB) and changes nothing if any part is invalid. After you confirm, it replaces the current user's applications and reminders in one database transaction with new ids; `finalStatus` is worked out again instead of read from the file. If anything goes wrong, such as a database error or a full browser storage, the data from before stays as it was.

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

## CSV import and export

The server routes (`app/api/import/csv`, `app/api/export/csv`) and the browser data layer used by the web demo and desktop app (`lib/demo/api.ts`) share the same code, so every version reads and writes the same files:

- `lib/csv.ts`: RFC 4180 reading and writing. Quoted fields may contain commas, doubled quotes (`""`) and line breaks.
- `lib/csv-import.ts`: checks each row, skips duplicates and applies the size limits.
- `lib/reports.ts`: `buildApplicationsCSV` for the export.

**Export:** UTF-8 with a byte order mark and CRLF line endings, so Excel shows Greek text correctly. A value that starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'`, so spreadsheet apps don't run it as a formula; import removes that one `'` again. `finalStatus` and `daysSinceApply` are worked out at export time. Exports contain personal data, and `*-export*.csv` files are ignored by git.

**Import:** paste CSV with a header row; columns can be in any order.

| Column | Rules |
|---|---|
| `company`, `roleTitle` | required, up to 200 characters |
| `dateApplied` | required, a date such as `2026-01-15` or a full ISO timestamp |
| `location`, `contactPerson`, `contactInfo`, `salary`, `source` | optional, up to 200 characters |
| `applicationLink` | optional web address; `https://` is added when it's missing |
| `notes` | optional, up to 5000 characters, may span several lines (quoted) |
| `nextFollowUp` | optional date |
| `step1Status`, `step2Status`, `step3Status` | `Passed` or `Rejected`; anything else becomes `Pending` |
| `id`, `daysSinceApply`, `finalStatus`, `createdAt`, `updatedAt` | ignored, so an export can be imported again |

- A row with the same company, role and day applied (ignoring case) as an existing application, or an earlier row in the same file, is skipped as a duplicate. Importing an export again adds nothing.
- Up to 1000 rows and 1 MB per import; larger pastes are refused with a message.
- Rows that can't be read (a quote that is never closed, a stray quote, too many columns) or that break a rule are skipped and listed with the line they start on. Rows with fewer columns than the header are filled with empty values.

## Checks

```sh
npm run lint
npx tsc --noEmit
npm test            # Vitest unit tests, no database needed
npm run build:demo
```
