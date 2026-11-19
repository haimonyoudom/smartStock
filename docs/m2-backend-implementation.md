
# SmartStock — M2 Database Implementation Completion

## Role

Act as a senior NestJS, Prisma ORM, and PostgreSQL/SQLite backend engineer.

Your task is to inspect, complete, and verify the existing SmartStock backend to satisfy **Milestone 2 (M2) Database Implementation Requirements**.

You must work with the existing codebase. Do not rebuild the project from scratch or blindly replace working implementations.

---

## 1. Project Context

SmartStock is a multi-tenant inventory and sales management system for small businesses.

### Existing architecture

- Frontend: Vue.js
- Backend: NestJS
- ORM: Prisma
- Database: Inspect the existing configuration and use the database already selected by the project.
- Authentication: JWT / existing authentication implementation
- Architecture: Modular NestJS backend

### Important existing decisions

- The application supports multiple businesses (multi-tenant).
- Each business has its own users, products, sales, and stock movements.
- A business owner manages the business.
- Employees can perform authorized sales and inventory operations.
- Every business-related database query must respect `businessId`.
- Preserve the existing authentication and authorization implementation.

### Existing documentation

Inspect these files before making changes:

- `docs/api-contract.md`
- `docs/smartstock-proposal.md`
- `docs/components.md`
- `api/README.md`

Also inspect:

- `api/prisma/schema.prisma`
- `api/package.json`
- Existing Prisma migrations
- Existing NestJS modules, controllers, services, DTOs, and tests.

Use the actual source code as the basis for your decisions.

---

# 2. Main Objectives

Complete all five M2 requirements.

## Requirement 1 — Create Database ERD

Create:

`docs/erd.md`

The ERD must represent the actual database schema, not an imaginary or redesigned schema.

Requirements:

1. Include at least three related entities.
2. Show all relevant database entities.
3. Show entity names and attributes.
4. Identify primary keys (PK).
5. Identify foreign keys (FK).
6. Show 1-N relationships.
7. Show N-N relationships.
8. Explain relationships briefly.

Use Mermaid ER diagram syntax.

Example:

```mermaid
erDiagram
    BUSINESS ||--o{ USER : has
    BUSINESS ||--o{ PRODUCT : owns
    BUSINESS ||--o{ SALE : records
    SALE ||--|{ SALE_ITEM : contains
    PRODUCT ||--o{ SALE_ITEM : included_in
```

Important:

- Verify the actual Prisma relations before drawing.
- Include join entities such as SaleItem when applicable.
- Include relevant entities such as Business, User, Product, Sale, SaleItem, StockMovement, and Session if they exist.
- Do not invent columns or relationships.
- Ensure the ERD matches `schema.prisma`.

## Requirement 2 — Prisma Schema, Migration, and Seed

### A. Inspect Prisma configuration

Check the installed Prisma version first.

The existing project uses Prisma 7, so verify compatibility with Prisma 7 configuration requirements.

If required, create or fix:

`api/prisma.config.ts`

Ensure:

- Database connection configuration is correct.
- Environment variables are loaded correctly.
- Prisma schema location is correct.
- Migration location is correct.
- Seed configuration is correct.
- Prisma Client generation works.

Do not downgrade Prisma or change the database provider without a clear technical reason.

### B. Verify schema.prisma

Inspect the existing schema and improve it only where necessary.

Requirements:

- Correct model relationships.
- Primary keys and foreign keys.
- Appropriate unique constraints.
- Appropriate indexes.
- Correct data types.
- Appropriate nullable and required fields.
- Multi-tenant ownership through `businessId`.
- Referential integrity.

Preserve the existing business logic and data model wherever possible.

### C. Database migrations

Ensure migrations are consistent with the current schema.

Run:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
```

If an existing migration is incorrect:

- Inspect it first.
- Understand whether it has already been applied.
- Do not delete migration history blindly.
- Do not reset the database without explicit permission.
- Create a new migration when appropriate.

### D. Database seeding

Create a proper repeatable seed script.

Suggested location:

`api/prisma/seed.ts`

The seed should create realistic development data:

- At least two businesses.
- Business owners.
- Employees.
- Products.
- Sales.
- Sale items.
- Stock movements.

Requirements:

1. Use realistic sample data.
2. Maintain correct foreign key relationships.
3. Ensure each business has isolated data.
4. Avoid duplicate records when the seed runs repeatedly.
5. Use Prisma Client.
6. Use transactions where multiple related records must be created atomically.
7. Do not expose real passwords or sensitive information.
8. Clearly document development-only credentials if test accounts are created.

Configure the appropriate Prisma 7 seed workflow.

Verify that seeding works.

---

## Requirement 3 — Replace In-Memory Services with Prisma

Inspect every existing NestJS service.

Prioritize:

- AuthService
- UsersService
- ProductsService
- SalesService
- StockMovementsService

Check whether any services still use:

- In-memory arrays.
- Hardcoded records.
- Temporary mock repositories.
- JSON files as runtime database storage.

Replace these implementations with Prisma database operations where necessary.

### Important rules

1. Preserve existing module architecture.
2. Preserve controller routes.
3. Preserve request DTOs unless a change is necessary.
4. Preserve response structures.
5. Preserve API contract status codes.
6. Preserve authentication and authorization behavior.
7. Preserve existing frontend compatibility.
8. Use dependency injection for PrismaService.
9. Handle database errors appropriately.
10. Avoid unnecessary duplicated queries.

### Multi-tenant security

This is especially important.

Every business-related query must be scoped to the authenticated user's business.

For example:

```typescript
await this.prisma.product.findMany({
  where: {
    businessId,
  },
});
```

Do not allow users from one business to access another business's:

- Products.
- Sales.
- Stock movements.
- Users.
- Reports.

Verify ownership before updating or deleting records.

Avoid relying only on an ID supplied by the frontend.

### API contract verification

Use:

`docs/api-contract.md`

Compare every existing controller endpoint with the documented API contract.

Check:

- HTTP method.
- URL.
- Request body.
- Response body.
- HTTP status code.
- Validation behavior.
- Authentication requirements.
- Authorization requirements.
- Error responses.

Do not silently change the API contract.

If a change is necessary, explain why and update the documentation consistently.

---

## Requirement 4 — Database Transactions

Inspect every operation involving multiple related database writes.

Use Prisma transactions whenever two or more writes must succeed or fail together.

### A. Sales creation

A sale must be atomic.

The transaction should handle:

1. Validate product availability.
2. Verify business ownership.
3. Create the Sale.
4. Create SaleItems.
5. Deduct product stock.
6. Create corresponding StockMovement records.

If one operation fails, all database changes must roll back.

### B. Stock adjustment

Stock adjustment must be atomic.

The transaction should:

1. Verify product ownership.
2. Update product quantity.
3. Create a StockMovement record.

If either operation fails, neither should be committed.

### C. Business registration

Review business and owner registration.

Ensure related records that must be created together use an atomic nested write or transaction.

### D. Other operations

Inspect other services for operations involving multiple writes.

Use transactions where consistency requires them.

### E. Concurrency and inventory safety

Review simultaneous sales and stock adjustments.

Prevent negative stock and lost updates.

Use appropriate database conditions, atomic updates, or transaction isolation.

Do not introduce unnecessary complexity.

Document important transaction decisions.

---

## Requirement 5 — README Documentation

Replace the default NestJS README with a useful SmartStock backend README.

Update:

`api/README.md`

Include the following sections.

### 1. Project Overview

Explain what SmartStock is and what the backend does.

### 2. Technology Stack

List:

- NestJS
- Prisma ORM
- Database provider
- TypeScript
- Authentication technology

Use the actual installed technologies.

### 3. Prerequisites

Explain required software and versions.

### 4. Installation

Provide the actual commands to install dependencies.

### 5. Environment Configuration

Explain the required `.env` variables.

Provide a safe `.env.example`.

Never expose real credentials.

### 6. Database Startup

Explain how to start the configured database.

If Docker is used, include the correct Docker commands.

### 7. Prisma Setup

Explain:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
```

Use commands compatible with the installed Prisma version.

### 8. Database Seeding

Explain how to run the seed script.

### 9. Running the API

Document development and production commands.

### 10. Testing

Explain how to execute unit tests and end-to-end tests.

### 11. API Documentation

Reference:

`docs/api-contract.md`

Include the actual API base URL.

---

# 3. Testing and Verification

After implementation, verify the entire backend.

Run the available checks:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
npm run build
npm run test
npm run test:e2e
```

Run commands from the correct `api/` directory and adjust only when the existing scripts require it.

Also verify:

- Database connection.
- Migration success.
- Seed success.
- Prisma Client generation.
- Authentication.
- Business registration.
- Product CRUD.
- Sales creation.
- Stock deduction.
- Stock movement creation.
- Stock adjustment.
- Business data isolation.
- API response status codes.
- Transaction rollback behavior.

Do not claim a test passed unless you actually ran it.

If a test fails:

1. Identify the root cause.
2. Fix it if it is within the M2 scope.
3. Run the test again.
4. Document unresolved issues honestly.

---

# 4. Important Development Rules

Follow these rules throughout the implementation.

1. Inspect before modifying.
2. Do not rewrite the whole backend.
3. Do not delete existing functionality.
4. Do not change frontend code unless a backend compatibility issue makes it necessary.
5. Do not change API routes or status codes unnecessarily.
6. Do not reset or delete existing database data without permission.
7. Do not delete existing migrations blindly.
8. Do not hardcode database credentials.
9. Do not weaken authentication or authorization.
10. Maintain multi-tenant data isolation.
11. Keep code consistent with existing project conventions.
12. Avoid unnecessary dependencies.
13. Keep documentation synchronized with the actual implementation.

If a requirement is already correctly implemented, verify it and leave it unchanged.

If something is ambiguous, inspect related files before making a decision.

---

# 5. Expected Deliverables

At the end, provide the following:

| Deliverable          | Expected location                    |
| -------------------- | ------------------------------------ |
| ERD                  | `docs/erd.md`                      |
| Prisma schema        | `api/prisma/schema.prisma`         |
| Prisma configuration | `api/prisma.config.ts` if required |
| Migration history    | `api/prisma/migrations/`           |
| Seed script          | `api/prisma/seed.ts`               |
| Updated services     | Existing NestJS service directories  |
| Updated README       | `api/README.md`                    |
| Environment example  | `api/.env.example`                 |
| Tests                | Existing test directories            |

Do not create duplicate files if equivalent files already exist.

---

# 6. Final Report

When all work is finished, provide a clear implementation report.

Use this format:

## M2 Completion Report

### 1. ERD

- Status: PASS / PARTIAL / FAIL
- Files created or updated.
- Relationships documented.

### 2. Prisma Schema, Migration and Seed

- Status: PASS / PARTIAL / FAIL
- Prisma version.
- Migration result.
- Seed result.

### 3. Prisma Service Integration

- Status: PASS / PARTIAL / FAIL
- Services modified.
- Remaining in-memory implementations, if any.
- API contract compatibility.

### 4. Database Transactions

- Status: PASS / PARTIAL / FAIL
- Transactions implemented.
- Operations protected.

### 5. README

- Status: PASS / PARTIAL / FAIL
- Documentation sections completed.

### 6. Test Results

List every command executed and its actual result.

### 7. Changed Files

List all created, modified, and deleted files.

### 8. Remaining Issues

Explain anything that could not be completed.

### 9. Final Assessment

State honestly whether SmartStock satisfies all five M2 requirements.

---

# Final Instruction

Work systematically from inspection to implementation to verification.

**Your priority is to complete M2 using the existing SmartStock architecture, not to redesign SmartStock.**

Do not stop after writing documentation. Actually implement, run, and verify the required changes wherever the environment permits.

Do not report 100% completion until all five requirements have been verified.
