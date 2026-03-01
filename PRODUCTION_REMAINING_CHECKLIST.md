# Production Remaining Checklist

## 1) Admin Account Provisioning (Secure Backend)
- Status: `IN_PROGRESS`
- Goal: Allow admin to create new users safely (not only update current profile).
- Tasks:
  - Add config for secured admin endpoint.
  - Wire web form to call backend endpoint for account creation.
  - Keep fallback behavior explicit when endpoint is not configured.
  - Add clear user messages for success/error.
- Acceptance:
  - Admin can create a new account (auth + profile) through secured backend.
- Progress note:
  - Web now supports calling `ADMIN_API_URL/admin/accounts`.
  - If endpoint is missing, UI falls back with explicit warning message.
  - API contract added: `ADMIN_ACCOUNT_API_CONTRACT.md`.
  - Backend reference implemented: `uptime-repo/supabase/functions/admin-accounts/index.ts` (to deploy).

## 2) QA Gate Execution in Real Environment
- Status: `IN_PROGRESS`
- Goal: Enforce quality thresholds in CI/runtime.
- Tasks:
  - Run `scripts/run_qa_gate.sh` against deployed/staging URL.
  - Run `scripts/qa_thresholds.sh` with target thresholds.
  - Fail pipeline when thresholds are below policy.
- Acceptance:
  - CI blocks release on failed quality gate.
- Progress note:
  - automation package ready: `scripts/run_production_gate.sh` (secrets + a11y + lighthouse + thresholds).

## 3) End-to-End Business Validation
- Status: `IN_PROGRESS`
- Goal: Validate complete request lifecycle with real roles.
- Tasks:
  - Scenario run: customer request -> provider assignment -> live tracking -> messages -> notifications -> payment read.
  - Verify data consistency between mobile and admin web.
  - Sign-off checklist with evidence.
- Acceptance:
  - Functional sign-off document completed.
- Progress note:
  - sign-off template ready: `E2E_BUSINESS_SIGNOFF.md`.

## 4) Responsive Certification (Web Admin)
- Status: `IN_PROGRESS`
- Goal: certify core routes on mobile/tablet/desktop and fix residual layout issues.
- Tasks:
  - Run viewport matrix on `#/login`, `#/dashboard`, `#/map`, `#/job-create`, `#/job-follow`, `#/accounts-create`, `#/settings`.
  - Fix any clipped action, hidden control, horizontal overflow.
  - Record evidence in QA artifacts.
- Acceptance:
  - No blocking responsive issue on tested routes at 320px / 768px / 1280px.
  - Core flows remain fully operable on all three viewport families.


Deployment checklist:
- Deploy edge function `admin-accounts`.
- Set function secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS`).
- Set `ADMIN_API_URL` in `admin_uptime/js/config.js`.
- Validate account creation flow from web admin.
