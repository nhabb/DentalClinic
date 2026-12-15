# The server: production and dev (basmaflow.com)

A Hostinger VPS (Ubuntu, Docker, 189.105.62.88) runs two separate copies of
the four apps: **production** on the production database (Supabase project
`oathpkdbyiaatiyeozfn`, Ireland) and **dev** on the dev database (the old
project `dvyxhakaszgkvzknfuli`, Singapore, with the mock clinics). They share
nothing but the machine and nginx: separate Docker projects, ports, secrets
and databases.

| Address | App | Container (127.0.0.1 only) |
|---|---|---|
| https://basmaflow.com | clinic app | `basmaflow` `clinic-app` :3000 |
| https://basmaflow.com/api/ | clinic API | `basmaflow` `clinic-api` :5000 |
| https://admin.basmaflow.com | platform console | `basmaflow` `platform-app` :3100 |
| https://admin.basmaflow.com/api/ | platform API | `basmaflow` `platform-api` :5100 |
| https://dev.basmaflow.com | dev clinic app | `basmaflow-dev` `clinic-app` :3001 |
| https://dev.basmaflow.com/api/ | dev clinic API | `basmaflow-dev` `clinic-api` :5001 |
| https://dev-admin.basmaflow.com | dev console | `basmaflow-dev` `platform-app` :3101 |
| https://dev-admin.basmaflow.com/api/ | dev platform API | `basmaflow-dev` `platform-api` :5101 |
| https://dev-mail.basmaflow.com | dev inbox (Mailpit) | `basmaflow-dev` `mailpit` :8025 |

The dev pages ask for a shared login (kept in `/etc/nginx/basmaflow-dev.htpasswd`;
change it there with `openssl passwd -apr1` and reload nginx; never commit it).
The dev APIs cannot ask for it (the console sends its own Bearer token), so they
answer 401 to anyone without the `bf_dev_gate` cookie, which a page hands out
once the password was given; its value is only in
`/etc/nginx/basmaflow-dev-gate.conf` on the server (and `DEV_GATE` in your local
backend `.env`, which the smoke scripts send). Sign-in and password routes are
limited per visitor address in nginx on every site (`limit_req`, 429), and
nginx drops a client's own `CF-Connecting-IP`, so the API's per-visitor limits
always see the real address.
Dev sends no WhatsApp message (`WHATSAPP_DRY_RUN=true`, no cron) and every
email it sends lands in the dev inbox, never at a real address.

## Deploy

From the `transcendence` folder (both repos side by side), with the branch you
want checked out in each:

```bash
bash DentalClinic/deploy/deploy.sh dev    # the dev sites first
bash DentalClinic/deploy/deploy.sh        # then production
```

It ships the code (never `.env` files), rebuilds the images on the server and
restarts what changed. A schema change goes to both databases first: dev with
`node scripts/apply-sql.js` in the backend repo (your local `.env` is dev),
production on the server (psql in Docker with `/root/migrate/new.env`).

## On the server

| Path | What |
|---|---|
| `/opt/basmaflow/src/`, `/opt/basmaflow-dev/src/` | the code of the last deploy (`src.old/` is the one before) |
| `/opt/basmaflow/env/`, `/opt/basmaflow-dev/env/` | each copy's secrets and settings (below) |
| `…/env/clinic-api.env` | clinic API secrets and settings |
| `…/env/platform-api.env` | platform API secrets and settings |
| `…/env/clinic-app.env.local` | `NEXT_PUBLIC_*` for the clinic app (baked in at build) |
| `…/env/platform-app.env.local` | `NEXT_PUBLIC_PLATFORM_API_URL` for the console |
| `/etc/nginx/sites-available/basmaflow` | `deploy/nginx/basmaflow.conf` |
| `/etc/nginx/sites-available/basmaflow-dev` | `deploy/nginx/basmaflow-dev.conf` |
| `/etc/cron.d/basmaflow` | production's WhatsApp reminder run every 15 minutes |
| `/opt/basmaflow/logs/`, `/opt/basmaflow-dev/logs/` | each copy's logs, one file per day (below) |

The dev env files were made from the local dev settings (the developer's
`.env` files) with the dev site's addresses, Mailpit as the mail server,
`EMAIL_CHECK=off` (mock addresses) and its own `CRON_SECRET`.

**Dev mail reaches real inboxes for the owner only (2026-12-15).** Mailpit
keeps every email dev sends and passes on for real only the addresses in
`/opt/basmaflow-dev/env/mailpit/` (server only, root, 600): `relay.yml` (the
mail service's login, copied from production's `SMTP_*`, and
`allowed-recipients`, a regular expression) and `mailpit.env`
(`MP_SMTP_RELAY_CONFIG=/relay/relay.yml`, `MP_SMTP_RELAY_MATCHING`, the same
expression). Today that is the owner's address and its `+aliases`. To let
another address through, widen both expressions and run
`docker compose -f docker-compose.dev.yml up -d mailpit`; delete the folder to
stop all real delivery. Never relay everything: the mock data holds
real-looking addresses of strangers, and dev sends reminders.

Changing an `.env` file: edit it, then in `/opt/basmaflow/src/DentalClinic/deploy`
run `docker compose up -d` (production) or `docker compose -f docker-compose.dev.yml up -d`
in `/opt/basmaflow-dev/src/DentalClinic/deploy` (dev). An API picks it up on
restart; a frontend `.env.local` needs a build first, since Next.js fixes
`NEXT_PUBLIC_*` at build time (simplest: deploy again).

The database connection must be session mode (Supavisor `:5432`), because the
API switches role per connection (`SET ROLE dental_app`). Docker's network has
no IPv6, so the direct `db.<ref>.supabase.co` host (IPv6 only) cannot be used
from the containers; the pooler host can.

HTTPS: one Let's Encrypt certificate for production's three names and one for
the three dev names, renewed by certbot's timer through `/var/www/certbot`,
which reloads nginx afterwards.

## Logs

Every line the apps print lands in a file per day, with the Beirut date and
time and the app it came from:

```
/opt/basmaflow/logs/2026-12-12.log        production
/opt/basmaflow-dev/logs/2026-12-12.log    dev

2026-12-12 22:52:09  clinic-api    [Nest] 1  - ... Nest application successfully started
```

```bash
tail -f /opt/basmaflow/logs/$(TZ=Asia/Beirut date +%F).log    # today, live
grep platform-api /opt/basmaflow/logs/2026-12-12.log           # one app
zgrep -i error /opt/basmaflow/logs/2026-11-30.log.gz           # older than a week
```

Days older than a week are gzipped, older than 90 days deleted. How: both
compose files log through Docker's journald driver, labelled with the project
and service, and `basmaflow-logs@basmaflow` / `basmaflow-logs@basmaflow-dev`
(systemd, `deploy/logs/`: the script as `/usr/local/bin/basmaflow-logs`, the
unit in `/etc/systemd/system/`) follow the journal into the files. Following
the journal, not the containers, is what keeps the lines a deploy would
otherwise throw away with the old containers. A restarted service carries on
from `logs/.cursor` without writing a line twice. The files hold what the apps
print (start-up, warnings, errors), not a line per page visit; nginx keeps
those in `/var/log/nginx/access.log`. `docker compose logs -f clinic-api` (add
`-f docker-compose.dev.yml` for dev) still works in the deploy folder.

After changing the script: copy it to `/usr/local/bin/basmaflow-logs` and
`systemctl restart basmaflow-logs@basmaflow basmaflow-logs@basmaflow-dev`.

## Backups

Supabase's free plan keeps no backups, so the server copies production's
database every night at 02:30 (`/etc/cron.d/basmaflow-backup` runs
`/opt/basmaflow/backup/pg-backup.sh`, a copy of `deploy/backup/pg-backup.sh`):
the app's schemas (public, app, agent) as a `pg_dump` custom-format file in
`/opt/basmaflow/backups/basmaflow-YYYY-MM-DD.dump`, root only, kept 14 days,
log in `/var/log/basmaflow-backup.log`. The files in Supabase Storage are not
in it. Restore one table with `pg_restore --table=<name>` into a scratch
database first, never straight onto production.
