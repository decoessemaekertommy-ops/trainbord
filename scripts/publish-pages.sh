#!/usr/bin/env bash
# Builds the v2 web app as static files into v2/ at the repo root, so GitHub Pages serves it at
# https://decoessemaekertommy-ops.github.io/trainbord/v2/ next to the current app. Commit v2/ afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."
NEXT_PUBLIC_BASE_PATH=/trainbord/v2 pnpm --filter @trainbord/web build
node scripts/security-headers.mjs apps/web/out
rm -rf v2 && cp -r apps/web/out v2
echo "Built into v2/ — commit and push to main to publish."
