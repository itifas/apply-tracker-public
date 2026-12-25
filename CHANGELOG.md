# Changelog

All notable changes to Apply Tracker. Versions match the git tags and the desktop app version in `desktop/package.json`.

## Unreleased

**Server version: back up before you upgrade, while the app is still running, and don't restart it.** Follow [Upgrading an existing install](backend/README.md#upgrading-an-existing-install).

### New

- One-file backup and restore in Settings, with every application, note, follow-up and timeline. The whole file is checked first, you see what's in it, and nothing is replaced until you confirm. A restore that fails leaves your data as it was.
- Delete all data in Settings, after typing DELETE.
- A timeline for every application: when you applied, when each step was passed or rejected, and when follow-ups were done. Changes are recorded from this version on; earlier ones show without a date.
- Save the job description and interview notes with an application, so you still have them when the posting is gone.
- A Contacts page with everyone you've entered as a contact, their email or phone, and their applications.
- Analytics shows reply, interview and offer rates, also for each place you found jobs.
- Interview steps can be changed on an application's page, and follow-ups added from there.
- "Add the usual follow-ups" plans them 3, 7, 14 and 30 days after applying. It skips past dates and applications that ended, and never changes follow-ups you already have.

### Changed

- Every page has the new design, and works on phones: the sidebar becomes a slide-out menu, and lists stack instead of scrolling sideways.
- The interview steps have the same names everywhere (Screen, Interview, Final), and the status is always in view in the list.
- Follow-ups are sorted by Overdue, Today, Tomorrow and Later, with a clear Done button.
- Analytics only shows numbers from your own applications. The made-up activity heatmap, the offers line that was always 0 and the "above average" advice are gone.
- Removed example-only parts that did nothing: notification preferences, reminder defaults, keyboard shortcuts, the sample account, the sample emails, attachments and the bell in the top bar. Settings no longer says that Gmail and Google Calendar are connected. Email, and Google and Outlook calendar sync, are marked as coming soon.
- After adding an application, its page opens.
- Accessibility: every field and button has a name, text contrast meets WCAG AA in every color palette, dialogs close with Escape, keep Tab inside and return the focus.
- Smoother motion: the route lines draw in once per session, and messages slide in and out.
- Each screen has its own browser tab title. New favicon, home-screen icon and link preview image.
- Privacy notice and terms describe the planned optional online version: database storage, consent-based anonymised analysis, and user control over their data.

### Fixed

- CSV files survive an export and import: line breaks, commas and quotes in notes, Greek text in Excel, and values that look like spreadsheet formulas. Applications you already have are skipped. Rows with mistakes are listed with their line number. Limits: 1,000 rows and 1 MB per import, 50,000 characters per note.
- Links are safe and complete: a job link without `https://` opens the right site, only web addresses can be saved as links, and contact details become a link only when they are an email, phone number or web address. The desktop app only opens web, email and phone links outside the app.
- The search, status filter and sorting of the list stay when you open an application and come back, or reload.
- A follow-up date chosen while adding an application shows up under Follow-ups.
- When something can't be saved, the reason is shown.
- When the browser's storage is full, the change is refused with a message and the earlier data stays. Stored data that can't be read is set aside instead of overwritten.
- A date shows and exports as the same day in every time zone. Imported dates such as 12/05/2026, and follow-ups planned across a clock change, no longer move to the day before.
- The calendar file follows the iCalendar standard: valid time stamps, folded long lines, and plain names for statuses and follow-ups.

### Server version

- Restarting no longer deletes your applications and reminders or resets your password. Sample data is only added to an empty database.
- There is no default password or secret any more. The app refuses to start without your own `AUTH_SECRET`, and without `SEED_PASSWORD` when it creates the first account. `npm run user:set-password` changes a password.
- It runs as a production build, so the login cookie needs HTTPS or `http://localhost`. A failed database migration stops the start instead of falling back to `prisma db push`.
- Two new migrations add one table and three empty columns. They keep all existing data.
- Applications without an answer change to No reply after 30 days by themselves. Before, the status stayed at Applied until the next edit.
- A missing company or an invalid date gets a clear message instead of a server error, with the same rules in every version. Signing in never sends you to another site.

### Web demo and repository

- Search engines are asked not to index the demo: every response sends `X-Robots-Tag: noindex, nofollow` and every page has a robots meta tag. robots.txt is unchanged so crawlers can still see this.
- "/" redirects to /dashboard/ with a 301 instead of a meta refresh.
- Docker Compose file, changelog, issue and pull request templates, automatic checks and code owners.
- The chart library Recharts is no longer used.

## 0.1.2 (23 November 2026)

- Redesigned dashboard: every application drawn as a line through Applied, Screen, Interview, Final and Offer.
- New Wayfinding palette and Overpass typeface; simpler sidebar and top bar.
- Privacy notice, terms of use and project principles (in the app and the repository).
- Sample contacts use `example.com` addresses; note that company names are trademarks of their owners.

## 0.1.1 (23 November 2026)

- 404 page, in-progress labels and "coming soon" messages for unfinished features.
- Working top bar search.
- Linux `.deb` and `.rpm` packages alongside the AppImage; download page with install steps per system.
- Web demo updates automatically after every push to `main`.

## 0.1.0 (23 November 2026)

- Static browser demo (`npm run build:demo`), hosted on Cloudflare at tracker.iakovostifas.com.
- Desktop app for Windows, macOS and Linux with automatic updates from GitHub Releases.

## 0.0.0 (27 May 2026)

- First public version: desktop-first prototype with PostgreSQL, login, applications, reminders, analytics, CSV import/export and `.ics` export.
