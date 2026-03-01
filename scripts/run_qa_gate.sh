#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:8080}"
OUT_DIR="${2:-./qa_reports}"

mkdir -p "$OUT_DIR"

if ! command -v npx >/dev/null 2>&1; then
  echo "[QA] npx not found. Install Node.js/npm to run Lighthouse checks."
  exit 1
fi

ROUTES=(
  "#/login"
  "#/dashboard"
  "#/map"
  "#/job-create"
  "#/accounts-create"
  "#/settings"
)

run_lighthouse() {
  local route="$1"
  local slug
  slug="$(echo "$route" | tr '#/' '__' | tr -cd '[:alnum:]_')"
  local out_json="$OUT_DIR/lighthouse_${slug}.json"

  echo "[QA] Lighthouse route: ${BASE_URL}${route}"
  npx --yes lighthouse "${BASE_URL}${route}" \
    --only-categories=accessibility,performance,best-practices \
    --quiet \
    --chrome-flags='--headless --no-sandbox --disable-gpu' \
    --output=json \
    --output-path="$out_json" >/dev/null

  echo "[QA] Report: $out_json"
}

for r in "${ROUTES[@]}"; do
  run_lighthouse "$r"
done

echo "[QA] Completed. Reports in: $OUT_DIR"
