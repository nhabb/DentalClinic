#!/bin/sh
# Nightly copy of production's database (installed as /opt/basmaflow/backup/pg-backup.sh,
# run by /etc/cron.d/basmaflow-backup). Supabase's free plan keeps no backups of its
# own, so this is the only way back from a bad migration or a deleted clinic.
#
# The app's schemas only (public, app, agent): Supabase manages auth and storage
# itself, and the files in Storage are not in the database. Custom format, so
# pg_restore can bring back one table. Kept 14 days, readable by root only.
# The password is PGPASSWORD in /root/migrate/new.env (chmod 600), never here.
set -eu
umask 077

DIR=/opt/basmaflow/backups
STAMP=$(date +%Y-%m-%d)
mkdir -p "$DIR"
chmod 700 "$DIR"

docker run --rm --env-file /root/migrate/new.env -v "$DIR":/b postgres:17-alpine \
  pg_dump "host=aws-1-eu-west-1.pooler.supabase.com port=5432 dbname=postgres user=postgres.oathpkdbyiaatiyeozfn sslmode=require" \
  --format=custom --no-owner --no-privileges \
  --schema=public --schema=app --schema=agent \
  --file="/b/basmaflow-$STAMP.dump.partial"

# Only a finished dump gets its name, so a failed night never replaces a good copy.
mv "$DIR/basmaflow-$STAMP.dump.partial" "$DIR/basmaflow-$STAMP.dump"
# pg_dump runs in a container, which ignores this umask: lock the copy down here.
chmod 600 "$DIR/basmaflow-$STAMP.dump"
find "$DIR" -name 'basmaflow-*.dump' -mtime +14 -delete
find "$DIR" -name '*.partial' -mtime +1 -delete
echo "$(date -Is) backup ok: $(du -h "$DIR/basmaflow-$STAMP.dump" | cut -f1)"
