#!/usr/bin/env bash
# scripts/ci/frontend.sh
# Install, lint, test and build the React frontend.
# The finished website ends up in frontend/dist.
set -euo pipefail

cd "$(dirname "$0")/../../frontend"

echo "==> Installing frontend dependencies (npm ci)"
npm ci --no-audit --no-fund

echo "==> Linting (ESLint and Prettier)"
npm run lint

echo "==> Running frontend tests"
npm test

echo "==> Building the production website"
npm run build

echo "==> Frontend build ready in frontend/dist"
