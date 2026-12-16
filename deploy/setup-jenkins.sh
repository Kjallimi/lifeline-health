#!/usr/bin/env bash
# setup-jenkins.sh: ONE-TIME setup of the build tools on the Jenkins server.
#
# Install Jenkins first (Lab 1 of the Jenkins lab guide), then run this from a copy of the repository:
#   sudo bash deploy/setup-jenkins.sh
#
# What it does:
#   1. Installs Node.js 26, PostgreSQL 16, Redis 7, Python 3 and git (the same versions as CI and the server)
#   2. Creates a throwaway TEST database (lifeline_test) and user for the backend tests
#   3. Checks that the jenkins user can see every tool
# In GitHub Actions, PostgreSQL and Redis were service containers. Here they live on the Jenkins server.
# It is safe to run again: steps that are already done are skipped.
set -euo pipefail

NODE_MAJOR=26

log()  { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
fail() { log "ERROR: $*"; exit 1; }

[[ $EUID -eq 0 ]] || fail "run this script with sudo"
id jenkins >/dev/null 2>&1 || fail "the jenkins user does not exist. Install Jenkins first (Lab 1)."

# ---------------------------------------------------------------- 1. Packages
log "Step 1/3: installing build tools"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q ca-certificates curl gnupg git postgresql redis-server python3

if ! command -v node >/dev/null || [[ "$(node -p 'process.versions.node.split(".")[0]')" != "$NODE_MAJOR" ]]; then
  log "installing Node.js $NODE_MAJOR from NodeSource"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" -o /tmp/nodesource_setup.sh
  bash /tmp/nodesource_setup.sh
  apt-get install -y -q nodejs
fi
systemctl enable --now postgresql redis-server

# ---------------------------------------------------------------- 2. Test database
log "Step 2/3: test database"
# Test-only password. This database holds no real data and only listens on this server.
if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='lifeline'" | grep -q 1; then
  log "database user lifeline already exists"
else
  sudo -u postgres psql -q -c "CREATE ROLE lifeline WITH LOGIN PASSWORD 'lifeline'"
fi
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='lifeline_test'" | grep -q 1 \
  || sudo -u postgres createdb -O lifeline lifeline_test

# ---------------------------------------------------------------- 3. Check as the jenkins user
log "Step 3/3: checking the tools as the jenkins user"
sudo -u jenkins -H bash -c '
  set -e
  echo "java:     $(java -version 2>&1 | head -n 1)"
  echo "node:     $(node -v), npm $(npm -v)"
  echo "git:      $(git --version)"
  echo "python:   $(python3 --version)"
  echo "postgres: $(pg_isready -h localhost)"
  echo "redis:    $(redis-cli ping)"
'
log "Setup complete. Next: create the lifeline-health Pipeline job in Jenkins."
