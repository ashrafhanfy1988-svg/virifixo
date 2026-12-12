#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-8787}"
BASE="http://127.0.0.1:${PORT}"
LOG_FILE="$(mktemp)"
HEADER_FILE="$(mktemp)"
HTML_FILE="$(mktemp)"
ASSET_FILE="$(mktemp)"

cleanup() {
  if [[ -n "${WRANGLER_PID:-}" ]]; then
    kill "$WRANGLER_PID" 2>/dev/null || true
    wait "$WRANGLER_PID" 2>/dev/null || true
  fi
  rm -f "$LOG_FILE" "$HEADER_FILE" "$HTML_FILE" "$ASSET_FILE"
}
trap cleanup EXIT

npx wrangler dev --local --ip 127.0.0.1 --port "$PORT" --inspector-port 0 >"$LOG_FILE" 2>&1 &
WRANGLER_PID=$!

ready=0
for _ in $(seq 1 40); do
  if curl --silent --output /dev/null "$BASE/"; then
    ready=1
    break
  fi
  if ! kill -0 "$WRANGLER_PID" 2>/dev/null; then
    cat "$LOG_FILE"
    echo "Wrangler local Preview worker exited before becoming ready" >&2
    exit 1
  fi
  sleep 1
done

if [[ "$ready" -ne 1 ]]; then
  cat "$LOG_FILE"
  echo "Wrangler local Preview worker did not become ready" >&2
  exit 1
fi

curl --fail --silent --show-error -D "$HEADER_FILE" "$BASE/" -o "$HTML_FILE"
grep -qi "^content-type: text/html" "$HEADER_FILE"
grep -qi "^content-security-policy:.*connect-src 'self'" "$HEADER_FILE"
if grep -qi "^content-security-policy:.*virifixo-1\.onrender\.com" "$HEADER_FILE"; then
  echo "Preview HTTP CSP unexpectedly allows the Production API" >&2
  exit 1
fi
grep -q "connect-src 'self'" "$HTML_FILE"
if grep -q "connect-src 'self' https://virifixo-1.onrender.com" "$HTML_FILE"; then
  echo "Preview HTML meta CSP was not replaced" >&2
  exit 1
fi

curl --fail --silent --show-error "$BASE/app.js" -o "$ASSET_FILE"
grep -q "IS_CLOUDFLARE_PREVIEW" "$ASSET_FILE"

echo "PASS: local Worker serves HTML and JS assets."
echo "PASS: HTTP and meta CSP restrict connect-src to self; Production API is absent."
