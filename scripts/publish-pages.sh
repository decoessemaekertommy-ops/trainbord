#!/usr/bin/env bash
# Builds the web app as static files into the site repository next to this one (github.com/trainbord/trainbord.github.io),
# which GitHub Pages serves at https://trainbord.github.io/. Commit and push that repository afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."
SITE_DIR="${SITE_DIR:-$PWD/../trainbord.github.io}"
[ -d "$SITE_DIR/.git" ] || { echo "No site repository at $SITE_DIR"; exit 1; }
NEXT_PUBLIC_BASE_PATH= pnpm --filter @trainbord/web build
node scripts/security-headers.mjs apps/web/out
find "$SITE_DIR" -mindepth 1 -maxdepth 1 ! -name .git ! -name README.md -exec rm -rf {} +
cp -r apps/web/out/. "$SITE_DIR/"
touch "$SITE_DIR/.nojekyll"
echo "Built into $SITE_DIR — commit and push it to publish."
