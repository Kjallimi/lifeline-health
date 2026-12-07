#!/usr/bin/env bash
# scripts/ci/package.sh
# Builds ONE release file: release/lifeline-<version>.tar.gz
# It holds everything the server needs and nothing it does not
# (no node_modules, no tests, no secrets).
# Needs: frontend/dist to exist (run scripts/ci/frontend.sh first).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

# A release name made of the date and the short commit id, e.g. 20261129-1405-3f2a9c1
SHA="${GITHUB_SHA:-$(git rev-parse HEAD 2>/dev/null || echo local)}"
VERSION="${RELEASE_VERSION:-$(date -u +%Y%m%d-%H%M)-${SHA:0:7}}"

if [[ ! -f frontend/dist/index.html ]]; then
  echo "ERROR: frontend/dist/index.html not found. Build the frontend first." >&2
  exit 1
fi

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
APP="$STAGE/lifeline"
mkdir -p "$APP/backend" "$APP/frontend" "$APP/scripts" "$APP/deploy"

echo "==> Staging release $VERSION"
cp -r backend/src backend/scripts backend/package.json backend/package-lock.json "$APP/backend/"
cp -r frontend/dist "$APP/frontend/dist"
cp -r database "$APP/database"
cp scripts/smoke_test.py scripts/site_check.sh "$APP/scripts/"
cp deploy/deploy.sh "$APP/deploy/"
echo "$VERSION" > "$APP/VERSION"

mkdir -p release
TARBALL="release/lifeline-${VERSION}.tar.gz"
tar -czf "$TARBALL" -C "$STAGE" lifeline

echo "==> Created $TARBALL ($(du -h "$TARBALL" | cut -f1))"
# Let GitHub Actions know the file name for later steps.
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "tarball=$TARBALL" >> "$GITHUB_OUTPUT"
fi
