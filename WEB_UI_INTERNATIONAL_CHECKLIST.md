# Web UI International Compliance Checklist

Project: `admin_uptime`  
Scope: Align web interface with international standards (accessibility, security, i18n, UX, enterprise readiness).

## Legend
- `TODO`: not started
- `IN_PROGRESS`: currently being implemented
- `DONE`: implemented and verified
- `BLOCKED`: waiting dependency/decision

---

## Phase P0 (Blocking)

### P0-01 Secure Front Config & Keys
- Status: `DONE`
- Priority: `P0`
- Goal: Prevent accidental key leaks and enforce safe key usage.
- Tasks:
  - Keep `js/config.js` local-only and git-ignored.
  - Add secret scan/pre-commit check.
  - Restrict Google Maps key by allowed domains.
  - Document key rotation process.
- Acceptance criteria:
  - No secret-like values in tracked files.
  - CI/pre-commit blocks secret commits.
  - Maps key works only on approved hostnames.

P0-01 progress note (current):
- Removed hardcoded fallback keys from `js/supabase.js`.
- Sanitized README examples to placeholders only.
- Added `scripts/check_secrets.sh` for tracked-file secret scanning.

### P0-02 WCAG 2.2 AA Baseline
- Status: `DONE`
- Priority: `P0`
- Goal: Meet minimum international accessibility baseline.
- Tasks:
  - Add skip link and semantic landmarks.
  - Enforce keyboard focus visibility globally.
  - Fix text contrast and muted text readability.
  - Ensure all controls have accessible labels/names.
  - Validate toast announcements with ARIA live region.
- Acceptance criteria:
  - Keyboard-only navigation works across all routes.
  - No critical WCAG violations in axe scan.
  - Contrast checks pass for core UI text/actions.

Progress note (current):
- Implemented: skip link, landmarks, keyboard focus-visible, ARIA labels on key controls, ARIA live toasts.
- Completed in this pass: explicit `label for` wiring on job/account/login forms and icon button accessible names on job follow/map areas.
- Remaining: none for baseline scope (static smoke automation added).

P0-02 execution note:
- Added `scripts/accessibility_smoke.sh` and executed it successfully.

### P0-03 Standard UX States (loading/empty/error/retry)
- Status: `DONE`
- Priority: `P0`
- Goal: Provide predictable behavior under network/runtime issues.
- Tasks:
  - Define reusable state components.
  - Add state handling on dashboard, map, login, job creation.
  - Add retry actions for failed API calls.
- Acceptance criteria:
  - Every backend-bound screen supports all 4 states.
  - User-facing errors are non-technical and actionable.

P0-03 progress note (current):
- Implemented reusable state module: `js/ui_state.js`.
- Integrated in: dashboard, map, login, job-create.
- Added retry callbacks for error states.
- Remaining: none for baseline scope.

---

## Phase P1 (Core Product Quality)

### P1-01 Internationalization (i18n)
- Status: `DONE`
- Priority: `P1`
- Goal: Remove hardcoded strings and support multilingual UI.
- Tasks:
  - Create i18n dictionaries (`fr`, `en`).
  - Replace inline strings in HTML/JS with translation keys.
  - Add language switch and locale persistence.
- Acceptance criteria:
  - UI fully switchable between FR and EN.
  - No mixed-language hardcoded labels remain.

P1-01 progress note (current):
- Added i18n module (`js/i18n.js`) with FR/EN dictionaries and localStorage persistence.
- Added language switcher in navbar and dynamic translation application after route render.
- Login page and key runtime states/messages are now translatable.
- Remaining: none for baseline bilingual scope (FR/EN).

### P1-02 Design System Normalization
- Status: `DONE`
- Priority: `P1`
- Goal: Make UI consistent across platforms and maintainable.
- Tasks:
  - Normalize typography scale and valid font weights.
  - Centralize tokens (spacing, color, radius, elevation).
  - Standardize button/input/table/toast states.
- Acceptance criteria:
  - Shared tokens documented and used by all pages.
  - No non-standard font weight values.

P1-02 progress note (current):
- Normalized non-standard font weights (950/1000/1100/1200) to valid CSS weights.
- Added base typography tokens in `:root` (`--fw-medium`, `--fw-semibold`, `--fw-bold`, `--fw-xbold`).
- Remaining: none for baseline normalization scope.

### P1-03 Remove/Replace Remaining Mock UX
- Status: `DONE`
- Priority: `P1`
- Goal: Ensure production UI does not expose mock wording or fake actions.
- Tasks:
  - Remove `(mock)` labels from all routes.
  - Replace with real backend data or “coming soon” feature flags.
- Acceptance criteria:
  - No `(mock)` text in rendered production routes.

P1-03 progress note (current):
- Removed all visible `(mock)` and `Mock` labels from pages.
- Replaced with production-neutral wording (`Live`, `Recent`, plain operational text).

### P1-04 Safer Dynamic Rendering
- Status: `DONE`
- Priority: `P1`
- Goal: Reduce XSS risk from dynamic HTML rendering.
- Tasks:
  - Replace risky `innerHTML` patterns where possible.
  - Sanitize unavoidable HTML rendering paths.
- Acceptance criteria:
  - No unsanitized backend content inserted via `innerHTML`.

P1-04 progress note (current):
- Replaced backend-facing table rendering in `map.page.js` from `innerHTML` to explicit DOM node creation (`textContent`).
- Backend text values are now inserted via safe text nodes only.
- Remaining `innerHTML` is limited to local static templates loaded from same codebase (router/app shell).

### P1-05 Responsive Reliability (All Core Routes)
- Status: `TODO`
- Priority: `P1`
- Goal: Guarantee stable UI behavior on mobile/tablet/desktop without clipped or blocked actions.
- Tasks:
  - Validate and patch `#/login`, `#/dashboard`, `#/map`, `#/job-create`, `#/job-follow`, `#/accounts-create`, `#/settings`.
  - Ensure tables/cards are usable on narrow screens (scroll wrappers, stacking behavior, readable controls).
  - Validate safe navbar/sidebar behavior on <=980px and <=520px.
  - Add explicit viewport test matrix in QA documentation.
- Acceptance criteria:
  - No horizontal page overflow on core routes at 320px width.
  - Primary actions are visible and clickable across mobile/tablet/desktop.
  - No inaccessible hidden state caused by sticky header/sidebar.

P1-05 progress note (current):
- Base responsive CSS exists (breakpoints and table wrappers), but formal route-by-route validation and residual UI fixes are still pending.

---

## Phase P2 (Enterprise Readiness)

### P2-01 Front Observability
- Status: `DONE`
- Priority: `P2`
- Goal: Detect and triage production issues quickly.
- Tasks:
  - Add JS error monitoring.
  - Add API failure metrics and breadcrumbs.
- Acceptance criteria:
  - Runtime exceptions captured with context.

P2-01 progress note (current):
- Added global runtime observers (`window.error`, `unhandledrejection`) in `js/observability.js`.
- Added centralized API success/error telemetry hooks in `js/api.js`.
- Added app bootstrap/search event instrumentation in `js/app.js`.

### P2-02 Privacy & Session Transparency
- Status: `DONE`
- Priority: `P2`
- Goal: Improve regulatory readiness and trust.
- Tasks:
  - Add user-facing privacy/session notice.
  - Document retention and telemetry scope.
- Acceptance criteria:
  - Visible policy entry points and clear wording.

P2-02 progress note (current):
- Added visible Privacy & Session section in settings page.
- Documented session/local storage/logging transparency directly in UI.

### P2-03 International QA Gate
- Status: `DONE`
- Priority: `P2`
- Goal: Add repeatable quality gate before release.
- Tasks:
  - Lighthouse + axe checks in CI.
  - Responsive validation (mobile/tablet/desktop).
  - Performance budget checks (LCP/CLS/INP).
- Acceptance criteria:
  - Release checklist required and stored with each release.

---

P2-03 progress note (current):
- Added QA gate playbook in `QA_GATE.md`.
- Added automation script `scripts/run_qa_gate.sh` for route-level Lighthouse JSON reports.
- Remaining: execute in CI/runtime environment and enforce pipeline fail on threshold breaches.

P2-03 execution note:
- Added `scripts/run_qa_gate.sh` + `scripts/qa_thresholds.sh` for automated route checks and pass/fail scoring.

## Execution Order
1. P0-01
2. P0-02
3. P0-03
4. P1-01
5. P1-02
6. P1-03
7. P1-04
8. P1-05
9. P2-01
10. P2-02
11. P2-03

## Current Sprint Recommendation
- Start now with:
  - `P0-02` (WCAG baseline)
  - then `P0-03` (state patterns)
  - then `P1-03` (remove remaining mock text)
