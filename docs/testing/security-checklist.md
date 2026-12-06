# Security checklist (project-derived)

> The repository does not contain the official course M3/Week 9 checklist.
> This is a provisional checklist based on the implemented architecture and
> available project requirements. Compare it with the course rubric before
> treating it as the final submission checklist.

## Implemented and verified

- [x] New passwords are hashed with Argon2id; legacy bcrypt hashes upgrade on
  successful login. Responses do not expose hashes, JWTs, or session IDs.
- [x] Authentication uses a signed, expiring JWT in an `HttpOnly`,
  `SameSite=Lax` cookie, backed by revocable database sessions.
- [x] Production cookie transport can require HTTPS with `COOKIE_SECURE=true`.
- [x] CORS is restricted to the configured `FRONTEND_ORIGIN` and credentials.
- [x] State-changing requests with a mismatched `Origin` are rejected.
- [x] DTO validation rejects unknown fields and transforms validated input.
- [x] Backend guards enforce authentication and owner/cashier roles.
- [x] Tenant-owned resources are scoped by the authenticated business.
- [x] Sale stock updates and movements are transactional; product stock
  adjustments and their movements are persisted through the API.
- [x] E2E tests require the isolated `smartstock_test` database and clean up
  only records belonging to their generated test businesses.
- [x] The frontend no longer depends on mock data, JSON Server, or browser
  storage for authentication.
- [x] The API contract and ERD describe the current resource and relationship
  fields, including nullable reasons on sale stock movements.
- [x] The tracked-file scan found only `api/.env.example` among environment
  and secret-named files; the local `.env` is ignored.
- [x] Current API and frontend dependency audits report no advisories. The
  Prisma CLI's vulnerable `effect` transitive dependency is pinned to a patched
  compatible release; unused Nest Mau and Vue Test Utils packages were removed.

## Remaining risks and follow-up

- [ ] Add rate limiting for login and registration before exposing the API
  publicly. No distributed rate-limit store is currently configured.
- [ ] Deploy behind HTTPS with `COOKIE_SECURE=true`; production deployment
  settings have not been tested in this local project.
- [ ] `Origin` validation allows requests that omit the header for
  non-browser-client compatibility. Enforce a required origin if the API is
  deployed only for browser clients.
- [ ] Re-run the course's exact M3 checklist when it is available. The course
  checklist itself was not found in the repository.

## Validation record

- Backend unit tests: 11 passed.
- Backend E2E tests: 5 passed against `smartstock_test`.
- Backend build: passed.
- Frontend type-check and production build: passed.
- Frontend source lint: passed.
- Browser verification: an authenticated session survived a page refresh;
  after server-side invalidation, the next protected page load redirected to
  login and displayed the expired-session notice.
- API and frontend `npm audit`: 0 vulnerabilities reported after compatible
  updates and removal of unused packages.
- Frontend unit tests: not run; no frontend test files currently exist.
