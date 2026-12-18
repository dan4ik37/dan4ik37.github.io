#!/bin/sh
# pack-sync.sh — ORACLE step 1: keep ~/d37-pack (a sparse, shallow clone of the PUBLIC site repo: d37/ and d37-preview/ only)
# at the site's main branch, so a site push reaches game.<domain> within 5 minutes. Small on disk: one snapshot, no history;
# old objects are dropped only when something new came. Run by d37-pack-sync.timer (systemd, every 5 min) as the normal user.
set -eu
cd "${PACK_DIR:-$HOME/d37-pack}"
before=$(git rev-parse HEAD)
git fetch --quiet --depth 1 origin main
after=$(git rev-parse FETCH_HEAD)
[ "$before" = "$after" ] && exit 0
git reset --quiet --hard FETCH_HEAD
git reflog expire --expire=now --all
git gc --quiet --prune=now
echo "pack-sync: $before -> $after"
