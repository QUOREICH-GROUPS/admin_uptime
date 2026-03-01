#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:8080}"
REPORT_DIR="${2:-./qa_reports}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "[GATE] 1/3 Secret scan"
./scripts/check_secrets.sh

echo "[GATE] 2/3 Accessibility smoke"
./scripts/accessibility_smoke.sh

echo "[GATE] 3/3 Lighthouse + thresholds"
./scripts/run_qa_gate.sh "$BASE_URL" "$REPORT_DIR"
./scripts/qa_thresholds.sh "$REPORT_DIR"

echo "[GATE] PASS: automated production gate completed"
