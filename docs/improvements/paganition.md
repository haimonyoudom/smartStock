
# Task: Complete Backend Requirements for Vendra

You are working on my existing project, **Vendra – Small Business Inventory and Sales Management System**.

My backend is built with NestJS, Prisma ORM, and a database. The frontend uses Vue 3.

I need you to inspect my existing project and complete the following backend requirements without breaking existing functionality.

## Important Rules

1. First, inspect the existing backend structure, Prisma schema, DTOs, controllers, services, guards, and modules.
2. Do not rewrite the entire backend.
3. Reuse existing implementations whenever possible.
4. Do not create duplicate endpoints, services, DTOs, or functionality.
5. Maintain the existing authentication, authorization, and multi-tenant architecture.
6. Every business-related query must respect `businessId` to prevent one business from accessing another business's data.
7. Make changes step by step and explain what you are changing.
8. Do not modify frontend functionality unless API integration requires it.

---

## 1. Pagination for Every Growing List

Implement pagination for all list endpoints that can grow over time.

Check at least:

- Products
- Sales
- Users / Cashiers
- Stock movements (if available)

Use a consistent response format:

```json
{
  "items": [],
  "total": 100,
  "page": 1,
  "pageSize": 10
}
```

Requirements:

- Support `page` and `pageSize` query parameters.
- Set sensible default values.
- Validate page and pageSize using DTOs.
- Prevent invalid or excessively large page sizes.
- Use Prisma `skip` and `take`.
- Use `$transaction` for `findMany` and `count` when appropriate.
- Support sorting only through an approved list of fields.
- Ensure pagination respects the current user's business ownership and role permissions.

Keep existing filters and search functionality working with pagination.

## 2. Search and Filtering with Pagination

At least one important resource must support searching and filtering together with pagination.

Prioritize Products.

Implement:

- Search by product name or SKU.
- Filter by product status if supported.
- Filter by low-stock products if supported.
- Pagination using page and pageSize.
- Consistent response format.

Example:

`GET /products?search=coffee&page=1&pageSize=10`

Ensure that search and filters are applied before pagination and that `total` represents the number of matching records.

Check whether the Sales module already supports useful filtering, such as date range or sale status. Reuse existing functionality where appropriate.

## 3. Environment Variable Validation

Use `@nestjs/config` to validate environment variables when the application starts.

Requirements:

- Inspect the existing ConfigModule setup.
- Validate required variables such as:
  - DATABASE_URL
  - JWT_SECRET
  - PORT (if required)
  - Other environment variables actually used by the application.
- Ensure required values cannot be empty.
- Validate appropriate data types and formats.
- Fail application startup with a clear error if required configuration is invalid.
- Never hardcode secrets or expose them in logs.

Use the existing configuration approach where possible.

## 4. Swagger Documentation

Set up Swagger documentation for the backend.

Requirements:

- Make Swagger available at `/docs`.
- Add a meaningful API title and description.
- Document existing controllers and endpoints.
- Document request DTOs, response structures, query parameters, and status codes.
- Configure Bearer JWT authentication.
- Make protected endpoints clearly identifiable.
- Include appropriate examples for important endpoints.

Do not create fake endpoints just for documentation.

## 5. Consistent API Error Response

Inspect every API error response and standardize its structure.

Use a consistent format similar to:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "timestamp": "2026-12-20T07:00:00.000Z",
  "path": "/products"
}
```

Requirements:

- Use a global exception filter if appropriate.
- Handle validation errors consistently.
- Handle 400, 401, 403, 404, 409, and 500 errors.
- Preserve meaningful error messages.
- Do not expose internal stack traces, database details, or sensitive information.
- Ensure errors from authentication, authorization, validation, and business logic follow the same structure.
- Avoid changing successful API response structures unnecessarily.

---

## 6. Testing and Verification

After implementation:

1. Run the existing unit tests.
2. Run the existing E2E tests.
3. Add or update tests for pagination.
4. Test search and filtering with pagination.
5. Test invalid environment configuration.
6. Verify Swagger loads at `/docs`.
7. Test the standard error response for:
   - Invalid input (400)
   - Missing authentication (401)
   - Insufficient permissions (403)
   - Resource not found (404)
   - Duplicate/conflicting data (409)

Also verify:

- Owner can only access their own business data.
- Cashiers cannot access owner-only information.
- Pagination does not expose another business's records.
- Existing functionality still works.

## 7. Final Report

When finished, provide:

1. Summary of what was already implemented.
2. What was missing or incorrect.
3. List of files created or modified.
4. Explanation of important code changes.
5. API endpoints and example requests.
6. Test results (passed/failed).
7. Any remaining issues.

**Important:** Do not claim a requirement is completed unless you have verified it through code inspection or testing.

Work on the existing Vendra project rather than creating a new implementation.
