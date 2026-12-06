# Week 9 Security Audit

**Date:** 2026-12-04  
**Scope:** Vue frontend and NestJS/Prisma API; generated Prisma code and `node_modules` excluded. No secret values are included.

| problem | where | attack | fix | test |
|---|---|---|---|---|
| SQL injection: checked, no issue found. No unsafe raw-query calls or raw SQL built from user input were found. | `api/src` | No confirmed injection route; no request applies. | None needed. | Read-only source review. |
| Mass assignment / privilege escalation: checked, no issue found. Validation rejects fields not declared in DTOs; reviewed writes use validated DTOs or explicit data. | `api/src/main.ts:12–17`; `api/src/products/products.service.ts:42–48` | No confirmed way to set role, owner, or another protected field. | None needed. | Read-only DTO and Prisma-write review. |
| IDOR: checked, no issue found. Reviewed ID routes use guards and business/tenant or owner scoping. | `api/src/products/products.controller.ts:23–24`; `api/src/products/products.service.ts:16–19, 42–48, 56–77`; `api/src/users/users.controller.ts:11–13`; `api/src/users/users.service.ts:14, 47`; `api/src/sales/sales.controller.ts:9`; `api/src/sales/sales.service.ts:150–154` | Safe check: `GET {{api}}/products/{{otherBusinessProductId}}` with your own session; it should return not found/denied. No IDOR confirmed. | None needed. | Source review. Existing E2E tests require the dedicated local test database and were not run. |
| Password/private data exposure: checked, no issue found. Auth responses project public user fields; the session lookup's nested user include is projected before being attached to the request. | `api/src/auth/auth.service.ts:72–86, 101–119`; `api/src/auth/auth.guard.ts:37–43`; `api/src/auth/auth.controller.ts:34–38`; `api/src/users/users.service.ts:11, 14` | No password hash reaches the reviewed responses. | None needed. | Focused auth response review; API unit tests passed. |
| XSS: checked, no `v-html`, `innerHTML`, or equivalent unsafe sink was found in the Vue source. Reviewed user-written values use interpolation. | `frontend/src`; examples: `frontend/src/pages/ProductDetailPage.vue:53`, `frontend/src/pages/AdminPage.vue:149–151` | No confirmed user-content execution path. | None needed. | Read-only source review. |
| Embedded database fallback credentials: removed. The API now fails fast if `DATABASE_URL` is unset. No high-confidence credential/token pattern was found in reachable Git history. `.env` is ignored; the local file's values are not recorded here. Test-only `JWT_SECRET` defaults remain confined to test setup. | `api/src/database/prisma.service.ts:8–16`; `api/.gitignore:6–8`; `api/test/setup.ts:2–3`; `api/test/e2e-setup.ts:3` | Before the fix, starting without `DATABASE_URL` selected the embedded development database credentials; no HTTP request was needed. | Require explicit `DATABASE_URL`; configure it outside source control. | `api/src/database/prisma.service.spec.ts` failed before the fix (constructor accepted the fallback) and passed after it. |
| API hardening: Helmet and explicit X-Powered-By disabling are enabled. Login and register are limited to 5 requests per client per 60 seconds. Production CORS is restricted to `FRONTEND_ORIGIN` (with a localhost development default). The default Nest error response was verified not to return internal error text or a stack trace. | `api/src/main.ts:8–11`; `api/src/common/security-headers.ts:1–6`; `api/src/auth/auth.module.ts:12`; `api/src/auth/auth.controller.ts:18, 27`; `api/src/common/origin-protection.middleware.ts:9–19`; `api/src/common/security-headers.spec.ts`; `api/src/auth/auth.throttling.spec.ts` | Before the rate-limit fix, six sequential `POST /auth/login` requests from one client all succeeded at the route layer (the sixth returned 200); after the fix, the sixth returns 429. Registration has the same limit. | Added Helmet, disabled X-Powered-By, and applied throttling to login/register. Exact-origin CORS and safe default error handling were already present. | New tests verify Helmet headers, absence of X-Powered-By, generic 500 responses without stack traces, and 429 on the sixth login/register request. |
| Dependency advisory: fixed. The prior frontend `cross-spawn` critical advisory is resolved; both dependency audits now report zero vulnerabilities. | `frontend/package.json` (`overrides.cross-spawn`); `frontend/package-lock.json`; `api/package-lock.json` | The prior advisory concerned Windows command injection in a development dependency; no attacker-controlled invocation path was confirmed. No HTTP request applies. | Pinned the transitive dependency to patched `cross-spawn` 7.1.x (resolved as 7.1.2). | `npm audit` in `api` and `frontend`: 0 vulnerabilities each. `npm ls cross-spawn --all` confirmed 7.1.2. |

## Validation

- API unit tests: 27 passed.
- API build: passed.
- Frontend type-check and production build: passed.
- API lint: passed with one existing warning in `api/test/setup.ts:3` (`no-unused-expressions`).
- `npm audit` in both `api` and `frontend`: 0 vulnerabilities.
- No attack requests were sent to a running deployment; request behavior was checked with isolated regression tests.

## Not fixed / needs follow-up

- The throttler uses in-memory storage. Deployments with multiple API instances should use shared storage to enforce a consistent limit across instances.
- Set `FRONTEND_ORIGIN` explicitly to the deployed frontend origin; the default is for local development.
- The history review covered reachable Git history. Review any unavailable remotes or unreachable commits separately if they are in scope; no secret values were printed.
- Production HTTP headers and error behavior were verified in isolated tests, not against a deployed environment.
