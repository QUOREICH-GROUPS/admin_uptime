#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "[A11Y] Running static smoke checks..."

# 1) Ensure skip link exists
if ! rg -n "skip-link" index.html >/dev/null; then
  echo "[A11Y] FAIL: skip link missing in index.html"
  exit 1
fi

# 2) Ensure focus-visible style exists
if ! rg -n ":focus-visible" css/styles.css >/dev/null; then
  echo "[A11Y] FAIL: :focus-visible style missing"
  exit 1
fi

# 3) Ensure toast has ARIA live role
if ! rg -n "toast-wrap.*aria-live" index.html >/dev/null; then
  echo "[A11Y] FAIL: toast ARIA live region missing"
  exit 1
fi

# 4) Detect labels without 'for' (excluding wrapped checkbox label style)
if rg -n "<label(?![^>]*for=|[^>]*class=\"lg-check\")" pages -P >/tmp/a11y_label_hits.txt; then
  echo "[A11Y] FAIL: found label without for="
  cat /tmp/a11y_label_hits.txt
  rm -f /tmp/a11y_label_hits.txt
  exit 1
fi
rm -f /tmp/a11y_label_hits.txt

# 5) Ensure key icon buttons have aria-label
if ! rg -n "btn-open-privacy|aria-label=\"Open notifications\"|aria-label=\"Open profile menu\"|aria-label=\"Show or hide password\"" components pages >/dev/null; then
  echo "[A11Y] FAIL: key aria-label hooks missing"
  exit 1
fi

echo "[A11Y] PASS: static smoke checks completed"
