#!/usr/bin/env bash
# Ships the code on this machine to the production server and rebuilds it.
#
#   bash DentalClinic/deploy/deploy.sh            (from the transcendence folder)
#
# Sends what git tracks in both repos plus new files git does not ignore, so
# .env files, keys and node_modules never leave this machine. Whatever branch
# each repo has checked out is what goes live. The server keeps its secrets
# in /opt/basmaflow/env, outside the code, and copies the two frontend
# .env.local files into place before building.
set -euo pipefail

SERVER="${SERVER:-root@189.105.62.88}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
REPOS=(DentalClinic BrightsmileClinicBack)

for repo in "${REPOS[@]}"; do
  printf 'Packing %-22s %s @ %s%s\n' "$repo" \
    "$(git -C "$ROOT/$repo" rev-parse --abbrev-ref HEAD)" \
    "$(git -C "$ROOT/$repo" rev-parse --short HEAD)" \
    "$([ -n "$(git -C "$ROOT/$repo" status --porcelain)" ] && echo ' (with uncommitted changes)')"
done

# One archive holding both repos under their own folder names.
(
  cd "$ROOT"
  for repo in "${REPOS[@]}"; do
    git -C "$repo" ls-files -co --exclude-standard | sed "s|^|$repo/|"
  done | tar --ignore-failed-read -czf - -T -
) | ssh "$SERVER" 'cat > /opt/basmaflow/incoming.tgz'

ssh "$SERVER" bash -s <<'REMOTE'
set -euo pipefail
cd /opt/basmaflow
rm -rf src.new && mkdir src.new
tar -xzf incoming.tgz -C src.new && rm incoming.tgz
cp env/clinic-app.env.local   src.new/DentalClinic/client-app/frontend/.env.local
cp env/platform-app.env.local src.new/DentalClinic/super-admin-app/frontend/.env.local
rm -rf src.old
[ -d src ] && mv src src.old
mv src.new src
cd src/DentalClinic/deploy
docker compose build
docker compose up -d --remove-orphans
docker image prune -f >/dev/null
docker compose ps --format 'table {{.Service}}\t{{.Status}}'
REMOTE
