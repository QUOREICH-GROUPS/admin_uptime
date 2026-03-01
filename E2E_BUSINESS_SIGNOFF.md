# E2E Business Sign-off (Web + Mobile)

Date:
Environment: (staging/prod)
Tester:

## Roles
- Admin web user
- Customer mobile user
- Provider mobile user

## Scenario A: Request Lifecycle

1. Customer creates request (mobile)
- Expected: request row created in `service_requests` with canonical `service_type`.
- Evidence: screenshot + request id.
- Result: [ ] PASS [ ] FAIL

2. Admin sees request impact in dashboard/web
- Expected: dashboard counters update consistently with request status model.
- Evidence: screenshot before/after.
- Result: [ ] PASS [ ] FAIL

3. Provider becomes visible on map
- Expected: `provider_presence` realtime reflected on web map.
- Evidence: map screenshot + timestamp.
- Result: [ ] PASS [ ] FAIL

4. Status progression
- Expected: status transitions consistent (`pending -> assigned -> en_route -> arrived -> in_progress -> completed/cancelled`).
- Evidence: timeline/log snapshots.
- Result: [ ] PASS [ ] FAIL

5. Notifications
- Expected: notifications generated and visible for proper user.
- Evidence: notification screen capture.
- Result: [ ] PASS [ ] FAIL

6. Messaging
- Expected: text/audio messages visible to request participants only.
- Evidence: chat screenshots (customer/provider).
- Result: [ ] PASS [ ] FAIL

7. Pricing / Payments read
- Expected: pricing/payment records visible where expected.
- Evidence: payment tab/screenshots.
- Result: [ ] PASS [ ] FAIL

## Scenario B: Admin Account Provisioning

1. Admin creates account from web
- Expected: backend endpoint creates auth user + profile.
- Evidence: endpoint response + Supabase rows.
- Result: [ ] PASS [ ] FAIL

2. New user login
- Expected: created user can sign in and access expected scope.
- Evidence: login success screenshot.
- Result: [ ] PASS [ ] FAIL

## Final Decision
- Overall: [ ] GO [ ] NO-GO
- Blocking issues:
- Notes:
