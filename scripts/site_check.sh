#!/usr/bin/env bash
# site_check.sh: checks the live website and API, and writes a timestamped log.
# A follow-up to the Class 5 server health monitor: same ideas, now pointed at our website.
#
# Usage:   bash scripts/site_check.sh [BASE_URL] [LOG_FILE]
# Example: bash scripts/site_check.sh http://203.0.113.10 ./site_check.log
# Cron:    */5 * * * * /opt/lifeline/current/scripts/site_check.sh http://localhost /var/tmp/site_check.log
#
# Exit codes: 0 = all checks passed, 1 = a check failed, 2 = curl is missing
set -uo pipefail

BASE_URL="${1:-http://localhost}"
LOG_FILE="${2:-./site_check.log}"
TIMEOUT=5
FAILURES=0

log() {
  local level="$1"; shift
  local line
  line="$(date '+%Y-%m-%d %H:%M:%S') [$level] $*"
  echo "$line"
  echo "$line" >> "$LOG_FILE"
}

command -v curl >/dev/null 2>&1 || { echo "curl is not installed" >&2; exit 2; }

# check NAME URL EXPECTED_TEXT
check() {
  local name="$1" url="$2" expected="$3" body code
  body="$(curl -sS --max-time "$TIMEOUT" -w '\n%{http_code}' "$url" 2>&1)"
  code="$(tail -n 1 <<< "$body")"
  if [[ "$code" == "200" ]] && grep -q "$expected" <<< "$body"; then
    log "OK" "$name returned 200 and contains \"$expected\""
  else
    log "FAIL" "$name: HTTP ${code:-none} from $url"
    FAILURES=$((FAILURES + 1))
  fi
}

log "INFO" "Starting site check for $BASE_URL"
check "Home page" "$BASE_URL/" "<div id=\"root\">"
check "API health" "$BASE_URL/api/health" '"status":"ok"'
check "Clinics API" "$BASE_URL/api/clinics" '"clinics"'

if [[ "$FAILURES" -eq 0 ]]; then
  log "INFO" "All checks passed"
  exit 0
fi
log "ERROR" "$FAILURES check(s) failed"
exit 1
