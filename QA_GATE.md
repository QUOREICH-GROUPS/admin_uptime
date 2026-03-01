# International QA Gate

## Accessibility
- Run Lighthouse accessibility >= 90
- Run axe checks and fix critical issues

## Responsiveness
- Validate desktop/tablet/mobile on core routes

## Performance
- Validate LCP/CLS/INP against targets

## Commands
```bash
# Example (requires Chrome installed)
npx lighthouse http://localhost:8080 --only-categories=accessibility,performance,best-practices --quiet
```

Manual routes to verify:
- #/login
- #/dashboard
- #/map
- #/job-create
- #/accounts-create
- #/settings


## Automation Script

```bash
./scripts/run_qa_gate.sh http://localhost:8080 ./qa_reports
```

Outputs:
- one JSON Lighthouse report per route in `./qa_reports`


## Threshold Gate

```bash
./scripts/qa_thresholds.sh ./qa_reports
```

Env vars (optional):
- `ACC_MIN` default `0.90`
- `PERF_MIN` default `0.70`
- `BP_MIN` default `0.90`
