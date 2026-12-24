#!/bin/sh
# Starts the server version in production mode. The app was built with the image.
set -e
export NODE_ENV=production

# Checks AUTH_SECRET and SEED_PASSWORD, then applies the migrations.
npx tsx scripts/prepare-server.ts

# Only fills an empty database; never deletes or overwrites anything.
npx tsx prisma/seed.ts

echo "Starting Apply Tracker..."
exec ./node_modules/.bin/next start
