#!/usr/bin/env bash
# Ships the code on this machine to the server and rebuilds it, as production
# (basmaflow.com) or as the dev sites (dev.basmaflow.com, on the dev database).
#
#   bash DentalClinic/deploy/deploy.sh          production  (from the transcendence folder)
#   bash DentalClinic/deploy/deploy.sh dev      dev sites
#
# Sends what git tracks in both repos plus new files git does not ignore, so
# .env files, keys and node_modules never leave this machine. Whatever branch
# each repo has checked out is what goes live. Each target keeps its secrets
# outside the code (/opt/basmaflow/env, /opt/basmaflow-dev/env) and copies its
# two frontend .env.local files into place before building, so a dev build
# carries the dev database's public keys and a production build production's.
set -euo pipefail

SERVER="${SERVER:-root@189.105.62.88}"
TARGET="${1:-prod}"
case "$TARGET" in
  prod) BASE=/opt/basmaflow;     COMPOSE=docker-compose.yml ;;
  dev)  BASE=/opt/basmaflow-dev; COMPOSE=docker-compose.dev.yml ;;
  *)    echo "usage: deploy.sh [prod|dev]" >&2; exit 1 ;;
esac
echo "Deploying to $TARGET ($BASE)"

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
) | ssh "$SERVER" "cat > $BASE/incoming.tgz"

ssh "$SERVER" "BASE=$BASE COMPOSE=$COMPOSE bash -s" <<'REMOTE'
set -euo pipefail
cd "$BASE"
rm -rf src.new && mkdir src.new
tar -xzf incoming.tgz -C src.new && rm incoming.tgz
cp env/clinic-app.env.local   src.new/DentalClinic/client-app/frontend/.env.local
cp env/platform-app.env.local src.new/DentalClinic/super-admin-app/frontend/.env.local
rm -rf src.old
[ -d src ] && mv src src.old
mv src.new src
cd src/DentalClinic/deploy
docker compose -f "$COMPOSE" build
docker compose -f "$COMPOSE" up -d --remove-orphans
docker image prune -f >/dev/null
docker compose -f "$COMPOSE" ps --format 'table {{.Service}}\t{{.Status}}'
REMOTE
