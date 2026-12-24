# Config

`.env.example` is the public template for the server version. Copy it to `.env` in this folder and fill in `AUTH_SECRET` and `SEED_PASSWORD`, which are empty in the template; git ignores `.env`. Docker Compose loads it for both the `app` and `db` services.
