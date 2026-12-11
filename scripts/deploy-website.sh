#!/usr/bin/env bash
# Upload website/ to cli.bestaso.app (W Lab VPS).
# Usage: scripts/deploy-website.sh [--dry-run]
# The nginx server block lives in deploy/nginx/ and only needs installing once.
set -euo pipefail

HOST="${APPSHIP_WEB_HOST:-wgroup@139.99.90.203}"
KEY="${APPSHIP_WEB_KEY:-$HOME/.ssh/id_ed25519_wlab}"
REMOTE_DIR="${APPSHIP_WEB_DIR:-/var/www/appship-cli}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

SSH=(ssh -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new)
# -rtz, not -a: keep server-side ownership instead of copying the local uid.
# The deploy user is not root, so rsync runs through sudo and ownership is handed to www-data afterwards.
FLAGS=(-rtvz --delete --exclude .DS_Store --rsync-path="sudo rsync")
DRY=false
[[ "${1:-}" == "--dry-run" ]] && FLAGS+=(--dry-run) && DRY=true

"${SSH[@]}" "$HOST" "sudo install -d -o www-data -g www-data -m 755 '$REMOTE_DIR'"
rsync "${FLAGS[@]}" -e "${SSH[*]}" "$ROOT/website/" "$HOST:$REMOTE_DIR/"
$DRY || "${SSH[@]}" "$HOST" "sudo chown -R www-data:www-data '$REMOTE_DIR' && sudo chmod -R u=rwX,go=rX '$REMOTE_DIR'"
