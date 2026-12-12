# Production server (basmaflow.com)

A Hostinger VPS (Ubuntu, Docker) runs all four apps; the database and file
storage stay on Supabase (project `oathpkdbyiaatiyeozfn`, Ireland).

| Address | App | Container (127.0.0.1 only) |
|---|---|---|
| https://basmaflow.com | clinic app | `clinic-app` :3000 |
| https://basmaflow.com/api/ | clinic API | `clinic-api` :5000 |
| https://admin.basmaflow.com | platform console | `platform-app` :3100 |
| https://admin.basmaflow.com/api/ | platform API | `platform-api` :5100 |

## Deploy

From the `transcendence` folder (both repos side by side), with the branch you
want checked out in each:

```bash
bash DentalClinic/deploy/deploy.sh
```

It ships the code (never `.env` files), rebuilds the images on the server and
restarts what changed. A schema change still goes to the database first,
with `scripts/apply-sql.js` in the backend repo.

## On the server

| Path | What |
|---|---|
| `/opt/basmaflow/src/` | the code of the last deploy (`src.old/` is the one before) |
| `/opt/basmaflow/env/clinic-api.env` | clinic API secrets and settings |
| `/opt/basmaflow/env/platform-api.env` | platform API secrets and settings |
| `/opt/basmaflow/env/clinic-app.env.local` | `NEXT_PUBLIC_*` for the clinic app (baked in at build) |
| `/opt/basmaflow/env/platform-app.env.local` | `NEXT_PUBLIC_PLATFORM_API_URL` for the console |
| `/etc/nginx/sites-available/basmaflow` | `deploy/nginx/basmaflow.conf` |
| `/etc/cron.d/basmaflow` | the WhatsApp reminder run every 15 minutes |

Changing an `.env` file: edit it, then
`cd /opt/basmaflow/src/DentalClinic/deploy && docker compose up -d` (an API
picks it up on restart; a frontend `.env.local` needs `docker compose build`
first, since Next.js fixes `NEXT_PUBLIC_*` at build time).

Logs: `docker compose logs -f clinic-api` (or any service) in that folder.

The database connection must be session mode (Supavisor `:5432`), because the
API switches role per connection (`SET ROLE dental_app`). Docker's network has
no IPv6, so the direct `db.<ref>.supabase.co` host (IPv6 only) cannot be used
from the containers; the pooler host can.

HTTPS: one Let's Encrypt certificate for the three names, renewed by certbot's
timer through `/var/www/certbot`, which reloads nginx afterwards.
