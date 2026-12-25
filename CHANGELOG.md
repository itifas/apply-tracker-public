# Changelog

All notable changes to Apply Tracker. Versions match the git tags and the desktop app version in `desktop/package.json`.

## Unreleased

- CSV import and export round-trip safely in every version (server, web demo, desktop): notes with line breaks, commas and quotes survive, Excel opens exports as UTF-8 (Greek text), values that look like spreadsheet formulas are neutralised, and importing an export again skips the existing applications instead of duplicating them. Rows with mistakes are listed with their line number; imports are limited to 1000 rows / 1 MB.
- **Server version, back up before upgrading:** restarting no longer deletes your applications and reminders or resets your password. Sample data is only added to an empty database. Steps: [Upgrading an existing install](backend/README.md#upgrading-an-existing-install).
- Server version: there is no default password or secret any more. The app refuses to start without your own `AUTH_SECRET`, and without `SEED_PASSWORD` when it creates the first account. `npm run user:set-password` changes a password.
- Server version: runs as a production build, so the login cookie needs HTTPS or `http://localhost`. A failed database migration now stops the start instead of falling back to `prisma db push`.
- Search engines are asked not to index the web demo: every response sends `X-Robots-Tag: noindex, nofollow` and every page has a robots meta tag. robots.txt is unchanged so crawlers can still see this.
- "/" now redirects to /dashboard/ with a 301 instead of a meta refresh.
- Each screen has its own browser tab title, such as "Dashboard | Apply Tracker".
- "Coming soon" roadworks tape across features that aren't built yet (Email, calendar sync, notifications, reminder defaults, keyboard shortcuts, account). The section underneath is dimmed and can't be used; the stripes drift slowly and stay still with reduced motion.
- The sidebar stays in view while scrolling long pages.
- Due follow-up markers sit inside the Follow-ups panel instead of on its border.
- Phones: the sidebar becomes a slide-out menu (menu button in the top bar; Escape, backdrop tap or choosing a page closes it), and the route map stacks each name above its line.
- Accessibility: every field, dropdown, toggle and icon button has a name; status colours, buttons and links meet WCAG AA contrast in light and dark mode; chart slices are described. Automated checks report no issues on any page.
- Placeholder email addresses (Settings account form, Email screen, server seed) use `example.com` instead of real domains.
- Status labels match the dashboard (Offer, No reply) and use the route-map colours.
- Favicon, home-screen icon and a link preview image for sharing.
- Dashboard motion and interaction polish: route lines draw in once per session within ~450ms, toasts slide in and out, press feedback on buttons, hover only on devices that can hover, tabular numerals where numbers line up.
- Settings → Back up downloads one file with every application, note and follow-up (including completed ones); Restore from backup checks the whole file first, shows what's in it, and replaces the tracker only after you confirm. Works the same in the server version (only your own data), web demo and desktop app.
- Privacy notice and terms describe the planned optional online version: database storage, consent-based anonymised analysis, and user control over their data.
- Repository organization: Docker Compose file, changelog, issue and pull request templates, automatic checks, code owners.
- Settings → Delete all data works: after you type DELETE to confirm, every application and follow-up is removed (in the server version, only your own). The confirmation dialogs also close with Escape.
- Links are safe and complete: a job link without `https://` opens the right site, only web addresses can be saved as links, contact details become an email, phone or web link only when they are one, and signing in never sends you to another site. The desktop app only opens web, email and phone links outside the app.
- Every dialog closes with Escape, keeps Tab inside, and returns the keyboard focus to the button that opened it.
- Applications: search, status filter and sorting stay when you open an application and come back, reload, or change a step. The list no longer disappears for a moment while it refreshes.
- Restore is safer: a backup made by the app always restores, whatever the length of the notes (files up to 50 MB). If the browser storage is full, the change is refused with a message and the earlier data stays. Stored data that can't be read is set aside instead of overwritten.
- Server version: applications without an answer change to No reply after 30 days by themselves, everywhere. Before, the status stayed at Applied until the next edit.
- Server version: a missing company or an invalid date gets a clear message instead of a server error. Every version now checks applications and follow-ups with the same rules.
- The calendar file follows the iCalendar standard: valid time stamps, folded long lines, and plain names for statuses and follow-ups.
- The Applications list, an application's page and the add form use the new design. The status is always in view, the interview steps have the same names everywhere (Screen, Interview, Final), and steps can be changed on the application's page.
- A follow-up date chosen while adding an application now also shows up under Follow-ups.
- Removed buttons that did nothing on an application's page (add note, update status, attachments).
- Dates show the right day west of UTC too.
- The Follow-ups page uses the new design: sorted by Overdue, Today, Tomorrow and Later, with a clear Done button, and done ones can be reopened. Follow-ups can also be added from an application's page.
- "Add the usual follow-ups" replaces the switches that did nothing. It skips past dates and applications that ended, and never changes follow-ups you already have.
- Saving a follow-up shows the reason when it fails.
- The Analytics page uses the new design and only shows numbers from your own applications: reply rate, offer rate, applications per month, how far they got and where they stand. The made-up activity heatmap, the offers line that was always 0 and the "above average" advice are gone.
- Settings, Email, sign-in, error and "page not found" screens use the new design.
- Removed example-only parts that didn't do anything: notification preferences, reminder defaults, keyboard shortcuts, the sample account, the sample emails and the bell in the top bar. Settings no longer says Gmail and Google Calendar are connected. Email, and Google and Outlook calendar sync, stay marked as coming soon.
- Every application has a timeline: when you applied, when each step was passed or rejected, and when follow-ups were done. Changes are recorded from this version on; earlier ones show without a date. The timeline is part of the backup, and older backup files still restore.
- Server version: the update adds one table and one column and keeps all existing data. Back up before updating, as always.
- Save the job description and interview notes with an application, so you still have them when the posting is gone. Both are in the backup and the CSV file.
- CSV import accepts notes of up to 50,000 characters (it was 5,000), so long notes survive an export and import.
- New Contacts page: everyone you've entered as a contact, with their email or phone and the applications they belong to. It uses the contact fields you already have, so there's nothing to move.
- Analytics shows the interview rate, and the reply and interview rates for each place you found jobs.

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
