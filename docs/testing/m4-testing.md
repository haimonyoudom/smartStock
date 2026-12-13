
# M4 – Week 12: Testing Implementation for Vendra

You are working on my existing project, **Vendra – Inventory and Sales Management System for Small Businesses**.

I need you to implement the M4 testing requirements for my semester project. Do not rebuild the application or change existing business logic unnecessarily.

## 1. First, inspect the existing project

Before making any changes:

- Inspect the complete backend and frontend folder structures.
- Identify the existing NestJS services, controllers, modules, Prisma models, guards, and authentication system.
- Identify the existing Vue components, pages, stores, and frontend testing setup.
- Check existing dependencies and testing configurations.
- Check whether there are existing tests that can be reused.
- Locate `src/testing/prisma-mock.ts` from the provided course starter files, if available.

First, provide a short report explaining:

1. What testing infrastructure already exists.
2. Which services contain important business rules.
3. Which API routes should receive E2E tests.
4. Which Vue page is the best candidate for a component test.
5. What needs to be added or modified.

**Wait for my approval before starting implementation.**

## 2. Prisma Mock Setup

Copy the course-provided `src/testing/prisma-mock.ts` into the appropriate location in my backend project.

Adapt the mock to support the actual Prisma models used by Vendra.

Include the models and methods needed by the services being tested, such as:

- User
- Business
- Product
- Sale
- SaleItem
- StockMovement

Only include models that actually exist in my Prisma schema.

Requirements:

- Mock Prisma methods used by the services.
- Support common operations such as `findMany`, `findUnique`, `findFirst`, `create`, `update`, `delete`, and transactions where needed.
- Keep the mock reusable across unit tests.
- Do not replace the real Prisma service or modify production database behavior.

## 3. Unit Tests – Backend Services

Create one unit test file for each service that contains important business rules.

Focus on testing:

**Authentication and Authorization**

- Valid authentication.
- Invalid credentials.
- User role restrictions.
- Business ownership restrictions.

**Products**

- Create a valid product.
- Reject invalid product information.
- Update an existing product.
- Prevent unauthorized access to another business's products.
- Handle insufficient or invalid stock adjustments.

**Sales**

- Create a valid sale.
- Calculate subtotal and total correctly.
- Update stock after a successful sale.
- Reject sales with insufficient stock.
- Prevent CASHIER users from accessing OWNER-only operations.
- Enforce business ownership.

**Users**

- OWNER can create and manage cashier accounts.
- CASHIER cannot create or manage other users.
- Users cannot access another business's accounts.

**Stock and Alerts**

- Correct stock adjustment calculations.
- Correct low-stock detection.
- Prevent invalid stock quantities.

Important:

- Only test business rules that actually exist in my implementation.
- Use mocked Prisma dependencies.
- Test both successful and unsuccessful scenarios.
- Keep tests independent and readable.
- Do not create meaningless tests just to increase the test count.

## 4. E2E Tests – Important API Routes

Create E2E tests for the most important Vendra API routes.

Prioritize:

- Authentication/login.
- Product management.
- Sales creation.
- User/cashier management.
- Stock adjustment, if implemented as a separate route.

For important protected routes, include these four scenarios:

1. **Success:** A valid authenticated user can perform the permitted operation.
2. **401 Unauthorized:** A request without a valid authentication token is rejected.
3. **403 Forbidden:** An authenticated user without the required role or business ownership is rejected.
4. **400 Bad Request or 409 Conflict:** Invalid input or a business-rule conflict is rejected.

Requirements:

- Use the existing NestJS application and guards.
- Use a test database or isolated test environment.
- Do not connect tests to my production database.
- Use realistic request bodies based on existing DTOs.
- Verify HTTP status codes and response data.
- Ensure tests do not depend on execution order.
- Clean up test data when necessary.

For multi-tenant behavior, verify that one business cannot access another business's products, sales, or users.

## 5. Vue Component Test – Frontend

Create at least one Vue component test for the most important page.

Recommended candidate: **New Sale page**.

Test:

- The page renders correctly.
- Available products are displayed.
- A user can select a product.
- Cart information updates correctly.
- The sale summary displays the correct total.
- Validation or error messages appear when appropriate.
- The page handles an unsuccessful API response.

Use the testing tools already installed in the project. If necessary, configure Vue Test Utils and Vitest.

Mock API calls and stores appropriately. Do not connect component tests to the real backend.

If New Sale is not suitable because of the existing component architecture, choose the most important existing page and explain why.

## 6. NPM Scripts

Ensure the backend has the following commands:

- `npm test` – runs backend unit tests.
- `npm run test:e2e` – runs backend E2E tests.

Configure the frontend test command if it is not already available.

Do not break existing development, build, lint, or start commands.

## 7. README Documentation

Update the README with a section named **Testing**.

Document:

- Required environment setup.
- How to run backend unit tests.
- How to run backend E2E tests.
- How to run frontend component tests.
- What each testing category covers.

Include these commands:

```bash
npm test
npm run test:e2e
```

Use the correct working directory for each command.

## 8. Final Verification

After implementation:

1. Run all backend unit tests.
2. Run all backend E2E tests.
3. Run frontend component tests.
4. Fix any failures caused by your changes.
5. Run the existing build and type-check commands.
6. Confirm that existing application functionality remains unchanged.

Provide a final report containing:

- Files created.
- Files modified.
- Unit test results.
- E2E test results.
- Vue component test results.
- Commands used to execute the tests.
- Any remaining issues.

Include a summary table:

| Requirement        | Status                    |
| ------------------ | ------------------------- |
| Prisma mock        | Completed / Not completed |
| Backend unit tests | Completed / Not completed |
| Backend E2E tests  | Completed / Not completed |
| Vue component test | Completed / Not completed |
| npm test           | Working / Not working     |
| npm run test:e2e   | Working / Not working     |
| README updated     | Completed / Not completed |

## Important Development Rules

- Do not rewrite existing application architecture.
- Do not modify business logic simply to make tests pass.
- Do not remove existing functionality.
- Do not use the production database for tests.
- Reuse existing dependencies whenever possible.
- Follow the current project coding conventions.
- Do not claim a test passes unless you actually execute it and verify the result.
- Work step by step and explain important changes.
- Ask for my approval before implementation after completing the initial inspection.

**Goal:** Complete the M4 testing requirements while preserving the existing Vendra application and its functionality.
