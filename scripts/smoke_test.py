#!/usr/bin/env python3
"""smoke_test.py: a quick "is the live site working?" check.

Uses only the Python standard library, like in the Python scripting class.

Usage:
    python3 scripts/smoke_test.py http://YOUR-ELASTIC-IP
    python3 scripts/smoke_test.py http://localhost:3000 --retries 3

Exit codes:
    0  every check passed
    1  at least one check failed
    2  wrong usage
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.request


def fetch_json(url, timeout):
    """Return (status_code, parsed_json). Raises on network errors."""
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        try:
            return error.code, json.loads(body)
        except json.JSONDecodeError:
            return error.code, {"raw": body[:200]}


def check_health(base, timeout):
    status, body = fetch_json(f"{base}/api/health", timeout)
    ok = status == 200 and body.get("status") == "ok" and body.get("database") == "ok"
    message = (
        f"/api/health -> HTTP {status}, status={body.get('status')}, "
        f"cache={body.get('cache')}, version={body.get('version')}"
    )
    return ok, message


def check_clinics(base, timeout):
    status, body = fetch_json(f"{base}/api/clinics", timeout)
    clinics = body.get("clinics", []) if isinstance(body, dict) else []
    ok = status == 200 and len(clinics) >= 1
    return ok, f"/api/clinics -> HTTP {status}, {len(clinics)} clinic(s)"


def run_check(name, check, base, timeout, retries, delay):
    """Run one check, retrying a few times because a fresh restart can take a moment."""
    for attempt in range(1, retries + 1):
        try:
            ok, message = check(base, timeout)
        except (urllib.error.URLError, OSError, ValueError) as error:
            ok, message = False, f"{name} -> could not connect ({error})"
        if ok:
            print(f"PASS  {message}")
            return True
        print(f"WAIT  attempt {attempt}/{retries}: {message}")
        if attempt < retries:
            time.sleep(delay)
    print(f"FAIL  {name}")
    return False


def main():
    parser = argparse.ArgumentParser(description="Smoke test the Lifeline Health API.")
    parser.add_argument("base_url", help="for example http://203.0.113.10")
    parser.add_argument("--timeout", type=float, default=5.0, help="seconds per request")
    parser.add_argument("--retries", type=int, default=5, help="attempts per check")
    parser.add_argument("--delay", type=float, default=3.0, help="seconds between attempts")
    args = parser.parse_args()

    base = args.base_url.rstrip("/")
    if not base.startswith(("http://", "https://")):
        print("ERROR: base_url must start with http:// or https://", file=sys.stderr)
        return 2

    print(f"Smoke testing {base}")
    checks = [("health", check_health), ("clinics", check_clinics)]
    results = [run_check(name, fn, base, args.timeout, args.retries, args.delay) for name, fn in checks]

    if all(results):
        print("All smoke tests passed.")
        return 0
    print("Smoke test FAILED.", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
