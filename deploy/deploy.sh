#!/usr/bin/env bash
# deploy.sh: installs one release on the EC2 server, safely.
# Usage (as the deployer user): bash deploy.sh ~/incoming/lifeline-<version>.tar.gz
# Exit code 0 = new release is live and healthy. Anything else = deploy failed.
set -euo pipefail

APP_DIR="/opt/lifeline"                       # releases/ and the "current" symlink live here
SERVICE="lifeline-api"                        # the systemd service that runs the API
HEALTH_URL="http://127.0.0.1:3000/api/health" # checked after every restart
KEEP=3                                        # how many releases to keep for rollback

log()  { echo "[$(date -u '+%Y-%m-%d %H:%M:%S')] $*"; }
fail() { log "ERROR: $*"; exit 1; }

TARBALL="${1:?Usage: deploy.sh <release.tar.gz>}"
[[ -f "$TARBALL" ]] || fail "release file not found: $TARBALL"

# 1. Lock: if another deploy is running, wait for it (up to 5 minutes).
exec 9>"$APP_DIR/.deploy.lock"
flock -w 300 9 || fail "another deploy is still running"

# 2. Extract the release into its own timestamped folder.
RELEASE="$APP_DIR/releases/$(date -u +%Y%m%d%H%M%S)"
mkdir -p "$RELEASE"
tar -xzf "$TARBALL" -C "$RELEASE" --strip-components=1
VERSION="$(cat "$RELEASE/VERSION")"
log "extracted $VERSION into $RELEASE"

# 3. Install production dependencies only (no test or lint tools).
(cd "$RELEASE/backend" && npm ci --omit=dev --no-audit --no-fund --loglevel=error) \
  || { rm -rf "$RELEASE"; fail "npm ci failed"; }

# 4. Migrate, then load the clinic and doctor list (seed is safe to repeat).
#    Runs as the app user, the only user that can read the env file.
for task in migrate seed; do
  sudo -u lifeline /usr/local/bin/lifeline-db-task "$RELEASE" "$task" \
    || { rm -rf "$RELEASE"; fail "database $task failed, live site unchanged"; }
done

# 5. Point "current" at the new release. mv -T swaps the link in one step.
PREVIOUS="$(readlink -f "$APP_DIR/current" || true)"
ln -sfn "$RELEASE" "$APP_DIR/current.new"
mv -Tf "$APP_DIR/current.new" "$APP_DIR/current"
log "current -> $RELEASE"

# Health check: up to 15 tries, 2 seconds apart. It must report the version we deployed.
healthy() {
  for _ in $(seq 1 15); do
    if curl -fsS --max-time 2 "$HEALTH_URL" 2>/dev/null | grep -q "\"version\":\"$1\""; then return 0; fi
    sleep 2
  done
  return 1
}

# 6. Restart the API and check it.
sudo /usr/bin/systemctl restart "$SERVICE"
if healthy "$VERSION"; then
  log "health check passed for $VERSION"
else
  log "health check FAILED for $VERSION, rolling back"
  [[ -n "$PREVIOUS" && -d "$PREVIOUS" ]] || fail "no previous release to roll back to"
  ln -sfn "$PREVIOUS" "$APP_DIR/current.new"
  mv -Tf "$APP_DIR/current.new" "$APP_DIR/current"
  sudo /usr/bin/systemctl restart "$SERVICE"
  if healthy "$(cat "$PREVIOUS/VERSION")"; then log "rolled back to $PREVIOUS"; else log "rollback is unhealthy too"; fi
  rm -rf "$RELEASE"
  fail "deploy of $VERSION failed"
fi

# 7. Keep the newest $KEEP releases and delete older ones. Names sort by date.
mapfile -t RELEASES < <(find "$APP_DIR/releases" -mindepth 1 -maxdepth 1 -type d | sort -r)
for old in "${RELEASES[@]:$KEEP}"; do
  log "removing old release $old"
  rm -rf "$old"
done
rm -f "$TARBALL"
log "deploy of $VERSION complete"
