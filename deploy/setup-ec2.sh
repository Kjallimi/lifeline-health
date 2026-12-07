#!/usr/bin/env bash
# setup-ec2.sh: ONE-TIME setup of a fresh Ubuntu 24.04 EC2 server for Lifeline Health.
#
# Run it from a copy of this repository on the server:
#   sudo DEPLOY_PUBLIC_KEY="ssh-ed25519 AAAA... github-actions-deploy" bash deploy/setup-ec2.sh
#
# What it does:
#   1. Installs Node.js 26, nginx, PostgreSQL 16 and Redis 7
#   2. Creates two users: "lifeline" (runs the app) and "deployer" (GitHub Actions logs in as this)
#   3. Creates the database, a database user and the env file with a random password
#   4. Installs the systemd service and the nginx site
#   5. Allows "deployer" to restart the app and run migrations, and nothing else
# It is safe to run again: steps that are already done are skipped.
set -euo pipefail

NODE_MAJOR=26
APP_DIR=/opt/lifeline
ENV_DIR=/etc/lifeline
ENV_FILE="$ENV_DIR/lifeline.env"
DB_NAME=lifeline
DB_USER=lifeline_app
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"

log()  { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
fail() { log "ERROR: $*"; exit 1; }
has_systemd() { [[ -d /run/systemd/system ]]; }

[[ $EUID -eq 0 ]] || fail "run this script with sudo"
grep -q 'VERSION_ID="24.04"' /etc/os-release || log "WARNING: this script was written for Ubuntu 24.04"
[[ -n "${DEPLOY_PUBLIC_KEY:-}" ]] || fail "set DEPLOY_PUBLIC_KEY to the PUBLIC deploy key (the .pub file)"
[[ "$DEPLOY_PUBLIC_KEY" == ssh-* ]] || fail "DEPLOY_PUBLIC_KEY does not look like a public key"

# ---------------------------------------------------------------- 1. Packages
log "Step 1/7: installing packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q ca-certificates curl gnupg nginx postgresql redis-server python3

if ! command -v node >/dev/null || [[ "$(node -p 'process.versions.node.split(".")[0]')" != "$NODE_MAJOR" ]]; then
  log "installing Node.js $NODE_MAJOR from NodeSource"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" -o /tmp/nodesource_setup.sh
  bash /tmp/nodesource_setup.sh
  apt-get install -y -q nodejs
fi
log "node $(node -v), npm $(npm -v), $(psql --version), $(nginx -v 2>&1), $(redis-server --version | cut -d' ' -f1-3)"

# ---------------------------------------------------------------- 2. Users
log "Step 2/7: creating users"
# "lifeline" runs the API. It has no password and cannot log in.
id lifeline >/dev/null 2>&1 || useradd --system --home-dir "$APP_DIR" --no-create-home \
  --shell /usr/sbin/nologin lifeline
# "deployer" is the only account GitHub Actions can log in as.
id deployer >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deployer
install -d -m 700 -o deployer -g deployer /home/deployer/.ssh
AUTH_KEYS=/home/deployer/.ssh/authorized_keys
touch "$AUTH_KEYS"
grep -qxF "$DEPLOY_PUBLIC_KEY" "$AUTH_KEYS" || echo "$DEPLOY_PUBLIC_KEY" >> "$AUTH_KEYS"
chown deployer:deployer "$AUTH_KEYS"
chmod 600 "$AUTH_KEYS"

# ---------------------------------------------------------------- 3. Folders
log "Step 3/7: creating folders"
install -d -m 755 -o deployer -g deployer "$APP_DIR" "$APP_DIR/releases"
install -d -m 750 -o root -g lifeline "$ENV_DIR"

# ---------------------------------------------------------------- 4. Database, cache and env file
log "Step 4/7: database, cache and env file"
if has_systemd; then systemctl enable --now postgresql redis-server; fi
# Ubuntu's Redis only listens on this machine (127.0.0.1) by default. Check it.
grep -qE '^bind 127\.0\.0\.1' /etc/redis/redis.conf || fail "Redis must listen on 127.0.0.1 only"
if [[ -f "$ENV_FILE" ]]; then
  # Keep the existing password so the database and the env file still match.
  DB_PASSWORD="$(sed -n 's|^DATABASE_URL=postgres://[^:]*:\([^@]*\)@.*|\1|p' "$ENV_FILE")"
else
  DB_PASSWORD="$(openssl rand -hex 24)"
fi
[[ -n "$DB_PASSWORD" ]] || fail "could not read the database password from $ENV_FILE"

if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1; then
  sudo -u postgres psql -q -c "ALTER ROLE $DB_USER WITH LOGIN PASSWORD '$DB_PASSWORD'"
else
  sudo -u postgres psql -q -c "CREATE ROLE $DB_USER WITH LOGIN PASSWORD '$DB_PASSWORD'"
fi
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 \
  || sudo -u postgres createdb -O "$DB_USER" "$DB_NAME"
# Make sure our user owns the database, so migrations can create tables.
sudo -u postgres psql -q -c "ALTER DATABASE $DB_NAME OWNER TO $DB_USER"

umask 027
cat > "$ENV_FILE" <<EOF
# Lifeline Health API settings. Read by systemd and the migration script.
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
DATABASE_URL=postgres://$DB_USER:$DB_PASSWORD@127.0.0.1:5432/$DB_NAME
REDIS_URL=redis://127.0.0.1:6379/0
CACHE_TTL_SECONDS=300
TRUST_PROXY=1
RATE_LIMIT_MAX=10
CORS_ORIGIN=
EOF
umask 022
chown root:lifeline "$ENV_FILE"
chmod 640 "$ENV_FILE"

# ---------------------------------------------------------------- 5. systemd service
log "Step 5/7: systemd service"
install -m 644 "$REPO_DIR/deploy/systemd/lifeline-api.service" /etc/systemd/system/lifeline-api.service
if has_systemd; then
  systemctl daemon-reload
  systemctl enable lifeline-api   # it starts on the first deploy, once a release exists
else
  log "systemd is not running here, skipping enable"
fi

# ---------------------------------------------------------------- 6. nginx
log "Step 6/7: nginx"
install -m 644 "$REPO_DIR/deploy/nginx/lifeline-security-headers.conf" /etc/nginx/snippets/
install -m 644 "$REPO_DIR/deploy/nginx/lifeline.conf" /etc/nginx/sites-available/lifeline
ln -sfn /etc/nginx/sites-available/lifeline /etc/nginx/sites-enabled/lifeline
rm -f /etc/nginx/sites-enabled/default
nginx -t
if has_systemd; then systemctl enable nginx && systemctl reload-or-restart nginx; fi

# ---------------------------------------------------------------- 7. Least-privilege sudo and SSH
log "Step 7/7: sudo rules and SSH settings"
# A small root-owned helper runs migrate or seed. The sudo rule names it with
# no wildcards, which both classic sudo and Ubuntu 26.04's sudo-rs accept.
install -m 755 -o root -g root "$REPO_DIR/deploy/lifeline-db-task" /usr/local/bin/lifeline-db-task
SUDOERS=/etc/sudoers.d/lifeline-deployer
rm -f "$SUDOERS.tmp"                      # left behind by an older version of this script
SUDOERS_TMP="$(mktemp)"                   # check the rule outside sudoers.d first
cat > "$SUDOERS_TMP" <<EOF
# deployer may restart the API and run migrate or seed as the app user. Nothing else.
deployer ALL=(root) NOPASSWD: /usr/bin/systemctl restart lifeline-api
deployer ALL=(lifeline) NOPASSWD: /usr/local/bin/lifeline-db-task
EOF
visudo -cf "$SUDOERS_TMP" >/dev/null || { rm -f "$SUDOERS_TMP"; fail "sudoers rule is invalid"; }
install -m 440 -o root -g root "$SUDOERS_TMP" "$SUDOERS"
rm -f "$SUDOERS_TMP"

# Keys only, no passwords, no root login. These match the Ubuntu EC2 defaults.
install -d -m 755 /etc/ssh/sshd_config.d
cat > /etc/ssh/sshd_config.d/60-lifeline.conf <<EOF
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
EOF
if has_systemd && sshd -t; then systemctl reload ssh; fi

log "Setup complete. Next: add the GitHub secrets and push to main to deploy."
