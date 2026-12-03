
# SmartStock — Restrict Cashier Sales Visibility

I want to improve sales authorization in my existing SmartStock application.

## Business requirements

OWNER:

- Can view all sales belonging to their business.
- Can view sales made by every cashier.
- Can view total business revenue.
- Can access sales reports and statistics.
- Can view all sale details belonging to their business.

CASHIER:

- Can view only sales they personally created.
- Can view only their own sale details.
- Can create new sales.
- Can view their own sales history.
- Cannot view other cashiers' sales.
- Cannot view owner-created sales.
- Cannot view total business revenue.
- Cannot access owner-only sales reports.

## Backend changes

Inspect:

- `api/src/sales/sales.service.ts`
- `api/src/sales/sales.controller.ts`
- Sales DTOs and Prisma schema.
- Any dashboard or reporting services.

Update the sales service so:

1. OWNER queries are filtered by their authenticated businessId.
2. CASHIER queries are filtered by both authenticated businessId and their authenticated user ID in createdById.
3. Individual sale details enforce the same ownership rules.
4. Never trust createdById or businessId supplied by the frontend.
5. Sale creation must automatically assign the authenticated user as the creator.
6. Preserve existing multi-tenant isolation.
7. Do not unnecessarily change the database schema.

## Frontend changes

Inspect `frontend/src/pages/SalesPage.vue` and related components.

- OWNER should see all business sales.
- CASHIER should see only their own sales.
- OWNER can see total business revenue.
- CASHIER can see only their personal sales total.
- Hide owner-only revenue reports and statistics from CASHIER.
- Preserve the existing UI design.

## Testing requirements

Add or update E2E tests:

1. OWNER sees all sales in their business.
2. CASHIER sees only their own sales.
3. CASHIER cannot see OWNER-created sales.
4. CASHIER cannot see another CASHIER's sales.
5. CASHIER cannot access another user's sale by changing the sale ID.
6. OWNER cannot access another business's sales.
7. CASHIER can create a sale.
8. The sale creator is assigned from the authenticated user, not request data.
9. Unauthenticated requests return 401.

Expected behavior:

- Unauthenticated: 401.
- Authenticated but forbidden role: 403.
- Sale belonging to another user/business: 404.

## Working instructions

- Inspect the existing implementation first.
- Do not modify files until you provide an implementation plan and wait for approval.
- Preserve existing functionality.
- Run relevant tests after implementation.
- Report all changed files and test results.
