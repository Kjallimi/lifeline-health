#!/usr/bin/env bash
# scripts/ci/backend.sh
# Install, lint, migrate, seed and test the backend.
# GitHub Actions runs this today. Jenkins will run the same file next week.
# Needs: DATABASE_URL pointing at a database whose name ends in _test,
#        and REDIS_URL pointing at a Redis server (the cache).
set -euo pipefail

cd "$(dirname "$0")/../../backend"

: "${DATABASE_URL:?DATABASE_URL must be set, for example postgres://lifeline:lifeline@localhost:5432/lifeline_test}"
: "${REDIS_URL:?REDIS_URL must be set, for example redis://localhost:6379/0}"

echo "==> Installing backend dependencies (npm ci)"
npm ci --no-audit --no-fund

echo "==> Linting (ESLint and Prettier)"
npm run lint

echo "==> Running database migrations"
npm run db:migrate

echo "==> Loading seed data"
npm run db:seed

echo "==> Running backend tests against PostgreSQL and Redis"
npm test

echo "==> Backend checks passed"
