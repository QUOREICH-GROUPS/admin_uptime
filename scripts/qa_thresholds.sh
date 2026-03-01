#!/usr/bin/env bash
set -euo pipefail

REPORT_DIR="${1:-./qa_reports}"
ACC_MIN="${ACC_MIN:-0.90}"
PERF_MIN="${PERF_MIN:-0.70}"
BP_MIN="${BP_MIN:-0.90}"

if [[ ! -d "$REPORT_DIR" ]]; then
  echo "[QA] Report directory not found: $REPORT_DIR"
  exit 1
fi

python3 - "$REPORT_DIR" "$ACC_MIN" "$PERF_MIN" "$BP_MIN" <<'PY2'
import json, sys, pathlib
report_dir = pathlib.Path(sys.argv[1])
acc_min = float(sys.argv[2])
perf_min = float(sys.argv[3])
bp_min = float(sys.argv[4])

files = sorted(report_dir.glob('lighthouse_*.json'))
if not files:
    print('[QA] No lighthouse_*.json reports found')
    sys.exit(1)

failed = False
for f in files:
    d = json.loads(f.read_text())
    cats = d.get('categories', {})
    acc = cats.get('accessibility', {}).get('score', 0)
    perf = cats.get('performance', {}).get('score', 0)
    bp = cats.get('best-practices', {}).get('score', 0)
    print(f"[QA] {f.name}: accessibility={acc:.2f}, performance={perf:.2f}, best-practices={bp:.2f}")
    if acc < acc_min or perf < perf_min or bp < bp_min:
        failed = True

if failed:
    print('[QA] FAILED thresholds')
    sys.exit(1)
print('[QA] PASSED thresholds')
PY2
