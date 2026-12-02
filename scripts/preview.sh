#!/bin/bash
# One command: scripts/preview.sh <builder-head-sha>
# Builds that head in a throwaway worktree, writes it under /preview/ with the demo save and isolated storage,
# commits on top of origin/main, pushes, and waits until the hosted bundle matches. Live files are never touched.
set -euo pipefail
SHA="$1"; REPO=/tmp/ls463; PV=/tmp/lsprev; B=/tmp/lsb
cd "$REPO"; git fetch -q origin
rm -rf "$B"; git worktree prune; git worktree add -f "$B" "$SHA" --detach >/dev/null
(cd "$B" && node scripts/build.mjs >/dev/null 2>&1 && git status --short | grep -v '^??' | head -3 || true)
MD5=$(md5sum "$B/dist/world-life.bundle.js" | cut -c1-32)
[ -d "$PV" ] || git worktree add -f "$PV" origin/main --detach >/dev/null
cd "$PV"; git fetch -q origin; git checkout -q --detach origin/main
node scripts/make-preview.mjs "$B" "$(echo $SHA | cut -c1-8)"
git add preview scripts
git -c user.name="Instinct Agent" -c user.email=agent@instinct.com commit -qm "preview: $SHA (not live)"
git push -q origin HEAD:main
for i in $(seq 1 18); do M=$(curl -s https://elsayedhawaa.github.io/life-sim/preview/bundle.js | md5sum | cut -c1-32); [ "$M" = "$MD5" ] && break; sleep 10; done
echo "preview head $SHA bundle md5 $MD5 hosted $M"
echo "live index md5 $(curl -s https://elsayedhawaa.github.io/life-sim/ | md5sum | cut -c1-32) live bundle md5 $(curl -s https://elsayedhawaa.github.io/life-sim/dist/world-life.bundle.js | md5sum | cut -c1-32)"
echo "URL https://elsayedhawaa.github.io/life-sim/preview/"
