#!/usr/bin/env bash
# scripts/ci/deploy.sh
# Copies the release to EC2 with scp, then runs deploy/deploy.sh there with ssh.
# Needs these environment variables:
#   EC2_HOST      public IP or DNS name of the server (the Elastic IP)
#   EC2_USER      the deploy user on the server (deployer)
#   SSH_KEY_FILE  path to the private deploy key (written from the EC2_SSH_KEY secret)
# Optional:
#   KNOWN_HOSTS   the server's host key line. If empty we fetch it with ssh-keyscan.
set -euo pipefail

: "${EC2_HOST:?EC2_HOST is not set}"
: "${EC2_USER:?EC2_USER is not set}"
: "${SSH_KEY_FILE:?SSH_KEY_FILE is not set}"

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TARBALL="$(find "$ROOT/release" -maxdepth 1 -name 'lifeline-*.tar.gz' 2>/dev/null | sort | tail -n 1)"
if [[ -z "$TARBALL" ]]; then
  echo "ERROR: no release/lifeline-*.tar.gz found. Run scripts/ci/package.sh first." >&2
  exit 1
fi

# Trust the server's identity so ssh does not stop to ask "are you sure?".
mkdir -p ~/.ssh
chmod 700 ~/.ssh
if [[ -n "${KNOWN_HOSTS:-}" ]]; then
  echo "$KNOWN_HOSTS" >> ~/.ssh/known_hosts
else
  ssh-keyscan -T 10 -H "$EC2_HOST" >> ~/.ssh/known_hosts 2>/dev/null
fi

SSH_OPTS=(-i "$SSH_KEY_FILE" -o BatchMode=yes -o ConnectTimeout=15)
REMOTE="${EC2_USER}@${EC2_HOST}"
NAME="$(basename "$TARBALL")"

echo "==> Uploading $NAME to $EC2_HOST"
ssh "${SSH_OPTS[@]}" "$REMOTE" "mkdir -p ~/incoming"
scp "${SSH_OPTS[@]}" "$TARBALL" "$ROOT/deploy/deploy.sh" "$REMOTE:~/incoming/"

echo "==> Running deploy.sh on the server"
# $NAME is meant to expand here, on the runner, before the command is sent.
# shellcheck disable=SC2029
ssh "${SSH_OPTS[@]}" "$REMOTE" "bash ~/incoming/deploy.sh ~/incoming/$NAME"
