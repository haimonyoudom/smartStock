
# SmartStock M3 — Complete Authentication & Frontend Integration

You are working on my existing project:

**SmartStock — Small Business Inventory & Sales Management System**

Your task is to bring the existing application into compliance with the M3 Integrated Application requirements (Week 9).

IMPORTANT: This is an existing project. Do NOT rebuild it from scratch, replace its architecture, or blindly rewrite working features.

Work with the current codebase and preserve existing functionality.

## 1. Project requirements

My M3 requirements are:

1. A User model with a role, and relations that define who owns what.
2. Registration and login using Argon2 and JWT.
3. A JWT authentication guard and a RolesGuard.
4. Ownership checks in services wherever a user changes data.
5. Vue frontend connected to the real API, including:
   - Authentication store.
   - Token management in one centralized location.
   - Login page.
   - Vue route guards.
6. Updated API contract documenting:
   - Which routes require authentication.
   - Which roles can access each route.
   - Which routes return 401.
   - Which routes return 403.

## 2. Existing project architecture

Backend:

- NestJS
- Prisma ORM
- PostgreSQL
- Argon2/JWT must replace the existing bcrypt/session authentication.

Frontend:

- Vue 3
- TypeScript
- Pinia
- Vue Router
- Fetch-based API client.

Database:

- Multi-tenant architecture.
- OWNER and CASHIER roles.
- Each business owns its users, products, sales, and related records.

Existing authentication currently uses bcryptjs and database-backed HttpOnly sessions. The goal is to migrate to Argon2 and JWT without unnecessarily changing the existing application architecture.

## 3. Phase 1 — Inspect before modifying

Before making changes:

1. Inspect the entire backend and frontend structure.
2. Read the Prisma schema.
3. Inspect authentication modules, guards, decorators, services, and DTOs.
4. Inspect all ownership checks in existing services.
5. Inspect the Vue authentication store, API client, login page, registration page, and router.
6. Read `docs/api-contract.md` and the existing ERD.
7. Inspect existing unit and E2E tests.

Create a short implementation plan containing:

- Existing implementation.
- Missing requirements.
- Files that need modification.
- New files that are necessary.
- Potential breaking changes.

Do not modify files until the inspection and plan are complete.

## 4. Phase 2 — Backend authentication

Implement the following:

### 4.1 Argon2 password hashing

- Replace bcryptjs with Argon2.
- Use Argon2id for password hashing.
- Update registration, login, and cashier account creation.
- Verify passwords using Argon2 verification.
- Never store plaintext passwords.
- Ensure existing user records are handled safely during migration.

Do not silently invalidate existing accounts. Explain any required password migration or reset strategy.

### 4.2 JWT authentication

Implement signed JWT authentication.

Requirements:

- Generate JWTs after successful registration and login.
- Include the authenticated user's ID, business ID, and role as appropriate.
- Configure a secure signing secret using environment variables.
- Set a reasonable token expiration.
- Verify signatures and expiration on protected requests.
- Never trust user ID, business ID, or role supplied by the frontend.
- Load or validate the current user's authorization information appropriately.

Prefer retaining the HttpOnly cookie approach for storing JWTs if compatible with the current architecture.

Do not expose the JWT to localStorage unnecessarily.

If using cookies, review:

- HttpOnly
- Secure
- SameSite
- CORS credentials
- CSRF protection

### 4.3 JWT authentication guard

Replace the session-based authentication guard with a JWT-verifying guard.

It must:

- Reject missing tokens with HTTP 401.
- Reject invalid tokens with HTTP 401.
- Reject expired tokens with HTTP 401.
- Attach the authenticated user to the request.
- Preserve the existing `@CurrentUser()` functionality or update all usages consistently.

### 4.4 RolesGuard

Preserve the existing RolesGuard and role decorators.

Ensure:

- OWNER can access owner-only operations.
- CASHIER cannot access owner-only operations.
- Unauthenticated requests return 401.
- Authenticated users with insufficient permissions return 403.

Do not duplicate authorization logic unnecessarily.

### 4.5 Logout and token revocation

Implement a safe logout strategy.

JWT logout must not simply clear the frontend state while leaving the server unaware of revoked tokens if the requirements expect immediate revocation.

Choose an appropriate strategy, such as token versioning, a revocation mechanism, or short-lived access tokens with a suitable refresh strategy.

Keep the solution proportional to this semester project. Avoid unnecessary complexity.

## 5. Phase 3 — Ownership and multi-tenancy

Review every service that reads or changes business-owned data.

Check:

- ProductsService
- SalesService
- UsersService
- StockMovementsService
- Any other service that changes business-owned records.

Requirements:

- Obtain businessId from the authenticated user.
- Never trust businessId supplied by the client.
- Include businessId in relevant database queries.
- Prevent one business from accessing another business's records.
- Ensure CASHIER cannot modify owner-only resources.
- Ensure sale creation validates that every product belongs to the authenticated business.
- Ensure stock movements belong to the correct business and user.

Use transactions where multiple related database operations must succeed or fail together.

Do not unnecessarily rewrite working ownership logic.

## 6. Phase 4 — Vue frontend integration

Inspect and update the existing frontend.

### Authentication store

Update the Pinia authentication store to support:

- Login.
- Registration.
- Logout.
- Restoring the authenticated user after page refresh.
- Current user information.
- Loading and error states.
- Authentication state.

Keep token handling centralized.

If using HttpOnly cookies, the frontend should not attempt to read the token directly. The browser should send the cookie through the centralized API client.

### API client

Update the existing fetch-based API client.

Ensure:

- All requests use the correct API base URL.
- Cookie credentials are configured when using HttpOnly JWT cookies.
- Authentication errors are handled consistently.
- 401 responses are handled appropriately.
- 403 responses display permission errors.
- Existing error handling is preserved where possible.

### Login and registration pages

Keep the existing UI and improve it only where necessary.

Ensure:

- Login connects to the real API.
- Registration connects to the real API.
- Errors are displayed clearly.
- Successful authentication updates the auth store.
- Logout clears authentication state.

### Vue route guards

Ensure:

- Unauthenticated users cannot access protected pages.
- OWNER-only pages cannot be accessed by CASHIER.
- Authenticated users can access permitted pages.
- Page refresh correctly restores authentication before checking routes.
- Unauthorized navigation redirects appropriately.

### Remove remaining mock data

Search the frontend for sample data and mock records.

Pay particular attention to:

- Sales.
- Products.
- Stock movements.
- Users.
- Dashboard statistics.

Replace mock data with real API calls wherever the backend already supports the functionality.

Do not remove sample data used intentionally for tests or development fixtures.

### Stock adjustment

Check the stock adjustment flow.

It should use the dedicated backend endpoint:

`POST /products/:id/adjust-stock`

It should not update stock quantity through the ordinary product update endpoint if doing so bypasses stock movement recording.

Preserve existing UI behavior.

## 7. Phase 5 — API contract and documentation

Update:

`docs/api-contract.md`

Document:

1. Argon2 password hashing.
2. JWT authentication.
3. Where the JWT is stored and how it is transmitted.
4. Token expiration and logout/revocation behavior.
5. Authentication requirements for every endpoint.
6. Allowed roles for every protected endpoint.
7. HTTP 401 versus 403.
8. Business ownership restrictions.
9. Request and response examples.

Use an endpoint table with these columns:

| Method | Endpoint | Authentication | Allowed roles | Success | Unauthorized/Forbidden |
| ------ | -------- | -------------- | ------------- | ------- | ---------------------- |

Update the ERD only if the actual database structure changes.

Keep documentation consistent with the actual implementation. Do not document features that have not been implemented.

## 8. Phase 6 — Testing

Update existing tests and add missing tests.

### Backend unit tests

Test:

- Argon2 password hashing.
- Correct password verification.
- Incorrect password rejection.
- JWT generation.
- JWT verification.
- Invalid and expired tokens.
- Role authorization.
- Business ownership restrictions.

### Backend E2E tests

Test the complete authentication flow:

1. Register an OWNER.
2. Login with correct credentials.
3. Access a protected endpoint.
4. Reject a request without authentication (401).
5. Reject an invalid JWT (401).
6. Reject an expired JWT (401).
7. Register or create a CASHIER.
8. Verify CASHIER can access permitted endpoints.
9. Verify CASHIER receives 403 on OWNER-only endpoints.
10. Verify one business cannot access another business's records.
11. Logout.
12. Verify revoked authentication cannot access protected endpoints.

Also test:

- Product creation and updating.
- Sales creation.
- Stock adjustments.
- User management.

### Frontend verification

Run:

- TypeScript type-check.
- Production build.
- Existing frontend tests, if configured.

Do not claim tests passed unless you actually ran them and inspected the results.

## 9. Phase 7 — Final M3 verification report

When implementation is complete, provide a report containing:

### A. M3 checklist

| Requirement                | Status    | Evidence                 |
| -------------------------- | --------- | ------------------------ |
| User model and roles       | PASS/FAIL | Files and implementation |
| Ownership relations        | PASS/FAIL | Prisma schema            |
| Argon2 password hashing    | PASS/FAIL | Auth service             |
| JWT registration/login     | PASS/FAIL | Auth service             |
| JWT authentication guard   | PASS/FAIL | Guard                    |
| RolesGuard                 | PASS/FAIL | Guard                    |
| Ownership checks           | PASS/FAIL | Services                 |
| Vue authentication store   | PASS/FAIL | Pinia store              |
| Centralized token handling | PASS/FAIL | API client               |
| Login page                 | PASS/FAIL | Vue page                 |
| Vue route guards           | PASS/FAIL | Router                   |
| Real API integration       | PASS/FAIL | API calls                |
| API contract               | PASS/FAIL | Documentation            |
| Unit and E2E tests         | PASS/FAIL | Test results             |

### B. Changed files

List every created, modified, or deleted file and explain why.

### C. Commands executed

Show the actual commands and their results.

### D. Remaining problems

List any unfinished requirements, errors, migration concerns, or known limitations.

### E. Three-minute M3 demo plan

Prepare a short demonstration showing:

1. Register an OWNER.
2. Login.
3. Access the application.
4. Show the authenticated user's information.
5. Demonstrate owner-only functionality.
6. Login as CASHIER.
7. Demonstrate permitted cashier functionality.
8. Demonstrate that cashier cannot access an owner-only operation (403).
9. Demonstrate an unauthenticated request returning 401.
10. Show tenant isolation if time permits.

## 10. Important working rules

- Do not rebuild the project.
- Do not remove existing features.
- Do not change the database schema unless necessary.
- Do not introduce unnecessary dependencies.
- Do not disable tests to make the project pass.
- Do not weaken security to simplify implementation.
- Do not hardcode JWT secrets.
- Do not trust frontend authorization as backend security.
- Do not silently ignore errors.
- Do not replace real API calls with mock responses.
- Preserve the existing Vue design and component structure.
- Use clear TypeScript types and NestJS best practices.
- Keep changes small and logically organized.
- Run relevant tests after each major phase.

**Most importantly: work incrementally. Inspect first, propose the implementation plan, and wait for my approval before changing files. After approval, implement one phase at a time and report the results before proceeding.**2
