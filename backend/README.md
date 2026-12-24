# Backend

Runtime configuration for the server version of Apply Tracker (Next.js API + PostgreSQL). The application code itself lives in [`../frontend`](../frontend).

```text
backend/
  config/   # .env.example (public template) and your ignored local .env
  docker/   # Dockerfile and container start script for the app service
```

## Run the stack

From the repository root:

```sh
cp backend/config/.env.example backend/config/.env
```

Set two values in `backend/config/.env`:

- `AUTH_SECRET`: your own random value, at least 32 characters. `openssl rand -base64 48` prints one, or let a password manager generate it.
- `SEED_PASSWORD`: the password for the first account (`SEED_USERNAME`, `it` in the template).

```sh
docker compose up -d --build
```

The app runs at http://localhost:3001 and the database in the `db` service (see [`../docker-compose.yml`](../docker-compose.yml)).

```sh
docker compose ps                    # status
docker compose logs app --tail=100   # app logs
docker compose restart app
docker compose down                  # stop; data stays in the postgres-data volume
docker compose down -v               # stop and delete the database
```

If the app doesn't come up, look at its log. When a setting is missing it prints `Apply Tracker did not start` with the reason, and Docker keeps retrying until you fix `backend/config/.env` and run `docker compose up -d`.

On an empty database, the first start creates the account and sample applications. Once an account exists, no start and no seed command changes or deletes anything. To run the seed yourself: `docker compose exec app npm run prisma:seed`.

## Back up and restore

Back up, with the stack running:

```sh
docker compose exec db sh -c 'pg_dump -U $POSTGRES_USER -Fc -f /tmp/backup.dump $POSTGRES_DB'
docker compose cp db:/tmp/backup.dump ./apply-tracker-backup.dump
docker compose exec db pg_restore --list /tmp/backup.dump
docker compose exec db rm /tmp/backup.dump
```

The third command should list `TABLE DATA public Application`; if it doesn't, the backup isn't usable. Keep the file outside this folder, and don't share it: it holds your data and password hashes.

Restore. This deletes everything that is in the database now and puts the backup in its place. Copy `apply-tracker-backup.dump` back into this folder first:

```sh
docker compose stop app
docker compose exec db rm -f /tmp/restore.dump
docker compose cp ./apply-tracker-backup.dump db:/tmp/restore.dump
docker compose exec db sh -c 'pg_restore -f /dev/null /tmp/restore.dump && dropdb -U $POSTGRES_USER --if-exists --force $POSTGRES_DB && createdb -U $POSTGRES_USER $POSTGRES_DB && pg_restore -U $POSTGRES_USER -d $POSTGRES_DB --single-transaction /tmp/restore.dump && rm /tmp/restore.dump && echo Restored'
```

It reads the whole backup first and stops before deleting anything if the file is missing or damaged. When it prints `Restored`, start the app with `docker compose up -d`. If it doesn't, leave the app stopped.

Only start the app again with this version or a newer one. Older versions delete the restored applications. The passwords are the ones from the backup too: if it is from before you replaced the old default password, change it again.

## Change a password

The app has no screen for this yet. For the account `it`:

```sh
docker compose run --rm -e NEW_PASSWORD='your new password' app npm run user:set-password -- it
```

It changes only that password. Changing `SEED_PASSWORD` has no effect on an existing account. Devices that are already signed in stay signed in for up to 7 days; to sign everyone out, also set a new `AUTH_SECRET` and run `docker compose up -d`.

## Upgrading an existing install

> **Versions up to 0.1.2 delete all applications and reminders, and reset the password, every time the app container starts.** Don't restart the app, Docker or the computer before you have a backup. If the app is already stopped, don't start it: run `docker compose up -d db` to start only the database, then back up.

1. **Back up** the running stack with the commands [above](#back-up-and-restore), before you change anything else.
2. **Stop the app** and get the new version:

   ```sh
   docker compose stop app
   git pull
   ```

   If you wrote your own compose file, keep its volume name and the name of the project folder. Otherwise the app starts with an empty new database, while your data is still in the old volume.

3. **Edit `backend/config/.env`:**
   - `AUTH_SECRET`: replace the example value with your own (`openssl rand -base64 48`). A value under 32 characters is refused too. Everyone is signed out and has to sign in again.
   - `SEED_PASSWORD`: not needed any more once you have an account. Remove the old `change-me-now`.
   - Leave `DATABASE_URL` and the `POSTGRES_` lines as they are.
4. **Build the new version:** `docker compose build app`. If the build fails, stop here: don't run `docker compose start app` or `restart app`, because that starts the old version.
5. **Change the password** if you ever used the old default `change-me-now`, which is public. Use the command [above](#change-a-password), before you start the app.
6. **Start it** and check your data:

   ```sh
   docker compose up -d
   docker compose logs app --tail=50
   ```

   The log should say `Seeding skipped`. A warning about the old default password means step 5 is still to do.

**The login cookie now needs a secure connection.** Browsers only keep it over HTTPS or on `http://localhost:3001`. Safari doesn't accept it on `http://localhost` either; use another browser or HTTPS there. If you open the app from other devices, for example `http://192.168.1.20:3001`, put it behind a reverse proxy with HTTPS, otherwise you return to the login page after signing in.

### Tables without migration history

Older versions ran `prisma db push` when the migrations failed, which leaves tables without a record of the migrations. If those tables match this version, the first start records the migrations and changes nothing else. If they don't match, the app doesn't start, prints the differences and leaves the tables alone. Keep your backup and [open an issue](https://github.com/itifas/apply-tracker-public/issues) with the printed differences, without your data.

### If a migration fails

The app doesn't start and tries nothing else. Keep the backup. The first failed start in `docker compose logs app` names the migration and the reason; later attempts only repeat that it failed. [Open an issue](https://github.com/itifas/apply-tracker-public/issues) with that message, without your data. Don't run `prisma db push` or `prisma migrate reset`: they can delete data.

## Secrets

- Put real values only in `backend/config/.env`, which git ignores.
- Keep `backend/config/.env.example` public-safe with placeholders.
- `AUTH_SECRET` and `SEED_PASSWORD` have no default; the app refuses the public values from older versions.
