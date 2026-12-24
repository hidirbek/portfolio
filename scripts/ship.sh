#!/usr/bin/env bash
# Builds the site, uploads the package to a server that runs Docker and restarts the container.
# The contact form's messages (data/) and .env on the server are left alone.
#
#   bash scripts/ship.sh root@your-server                 # folder on the server: /opt/portfolio
#   bash scripts/ship.sh root@your-server /srv/portfolio
set -euo pipefail

SERVER="${1:?Usage: bash scripts/ship.sh user@server [folder]}"
DIR="${2:-/opt/portfolio}"
case "$DIR" in
  /*/*) ;;
  *) echo "The folder must be a full path such as /opt/portfolio" >&2; exit 1 ;;
esac

cd "$(dirname "$0")/.."
npm run pack

# The container runs as user 1000 and writes only to data/. Old build files go, so stale
# assets do not pile up.
ssh "$SERVER" "mkdir -p '$DIR/data' && chown 1000:1000 '$DIR/data' && chmod 700 '$DIR/data' && rm -rf '$DIR/dist' '$DIR/server'"
tar -C deploy/site -czf - . | ssh "$SERVER" "tar --no-same-owner -xzf - -C '$DIR'"
ssh "$SERVER" "cd '$DIR' && docker compose up -d --build 2>&1 | tail -n 12 && sleep 6 && docker compose ps"
