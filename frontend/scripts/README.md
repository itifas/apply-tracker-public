# Scripts

- `build-demo.mjs`: builds the static, browser-only demo into `frontend/out` (`npm run build:demo`). The desktop app reuses this build through `desktop/build-web.js`.

- `prepare-server.ts`: checks the settings and applies the migrations before the server version starts.
- `set-password.ts`: sets the password of an existing account (`npm run user:set-password -- <username>`, with the password in `NEW_PASSWORD`).

The Prisma seed runs with `npm run prisma:seed` from `frontend/`. It only fills an empty database and needs `SEED_PASSWORD`; it never deletes or overwrites anything.
