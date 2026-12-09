
# SmartStock — M3 Manual Testing Guide

**Project:** SmartStock — Small Business Inventory & Sales Management System
**Module:** M3 — Integrated Application
**Purpose:** Verify authentication, authorization, ownership, API integration, and Vue UI behavior before the classroom demonstration.

---

## 1. Testing Objectives

This checklist verifies all five M3 requirements:

1. User model, roles, and database ownership relationships.
2. Registration and login using Argon2 and JWT, including authentication and roles guards.
3. Business ownership checks in backend services.
4. Vue frontend authentication store, centralized session handling, login page, and route guards.
5. API contract documenting authentication requirements, allowed roles, HTTP 401, and HTTP 403.

### Expected user roles

| Role    | Permissions                                                          |
| ------- | -------------------------------------------------------------------- |
| OWNER   | Manage products, staff, stock, and view all business sales.          |
| CASHIER | View products, adjust stock, create sales, and view their own sales. |

### Expected HTTP status codes

| Status | Meaning                                                        |
| ------ | -------------------------------------------------------------- |
| 200    | Request successful                                             |
| 201    | Resource created                                               |
| 204    | Successful request with no response body                       |
| 400    | Invalid request data                                           |
| 401    | Not authenticated                                              |
| 403    | Authenticated but forbidden                                    |
| 404    | Resource not found or outside access scope                     |
| 409    | Business conflict, such as duplicate SKU or insufficient stock |
| 422    | Stock adjustment would make stock negative                     |

---

## 2. Prepare the Testing Environment

### 2.1 Start the database

Open a terminal:

```bash
cd api
npm run docker:db
```

Make sure PostgreSQL is running.

### 2.2 Configure the API environment

Check `api/.env`:

```env
DATABASE_URL="postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock"
PORT=3000
FRONTEND_ORIGIN="http://localhost:5173"
COOKIE_SECURE=false
JWT_SECRET="your-long-random-secret-at-least-32-characters"
```

Use your existing database configuration if it is already working.

### 2.3 Start the backend

```bash
cd api
npm run start:dev
```

Expected:

- NestJS starts successfully.
- Database connection succeeds.
- API listens on port 3000.

### 2.4 Start the frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

Open:

```text
http://localhost:5173
```

### 2.5 Install REST Client

In VS Code:

1. Open Extensions.
2. Search for `REST Client`.
3. Install the extension by Huachao Mao.
4. Create a file:

```text
api/test/m3-manual-test.http
```

REST Client captures cookies returned by the API. Keep the requests on `localhost:3000` so the authentication cookie is reused.

**Important:** Registration and login return an HttpOnly cookie, not a JWT in the JSON response. Do not manually copy a token into an Authorization header. REST Client should retain the cookie for subsequent requests.

For state-changing requests, include the trusted Origin header:

```http
Origin: http://localhost:5173
```

---

# 3. REST Client — API Manual Testing

## Test preparation

Create two users:

- OWNER: `owner.m3@test.com`
- CASHIER: `cashier.m3@test.com`

Use unique emails if those accounts already exist.

Create two products:

- Jasmine Rice — SKU `RICE-001`
- Mineral Water — SKU `WATER-001`

Keep the generated IDs from the API responses. You will need them in later tests.

## 3.1 Authentication tests

### Test A1 — Register OWNER

```http
### A1: Register owner
POST http://localhost:3000/auth/register
Content-Type: application/json
Origin: http://localhost:5173

{
  "businessName": "M3 Test Mart",
  "businessType": "Grocery",
  "name": "Test Owner",
  "email": "owner.m3@test.com",
  "password": "OwnerPass123!"
}
```

Expected: `201 Created`

Verify:

- User is created.
- Role is `OWNER`.
- Business is created.
- Business ID is included.
- Password and password hash are not returned.
- Response includes a `Set-Cookie` header.
- Cookie is HttpOnly.

### Test A2 — Check current session

```http
### A2: Current user
GET http://localhost:3000/auth/me
```

Expected: `200 OK`

Verify the returned user is the OWNER.

### Test A3 — Login with correct password

```http
### A3: Login owner
POST http://localhost:3000/auth/login
Content-Type: application/json
Origin: http://localhost:5173

{
  "email": "owner.m3@test.com",
  "password": "OwnerPass123!"
}
```

Expected: `200 OK`

Verify that the session cookie is issued.

### Test A4 — Login with incorrect password

```http
### A4: Incorrect password
POST http://localhost:3000/auth/login
Content-Type: application/json
Origin: http://localhost:5173

{
  "email": "owner.m3@test.com",
  "password": "WrongPassword123!"
}
```

Expected: `401 Unauthorized`

Verify that the API does not reveal whether the password or email was incorrect.

### Test A5 — Register CASHIER

```http
### A5: Register another business owner first, if needed
POST http://localhost:3000/auth/register
Content-Type: application/json
Origin: http://localhost:5173

{
  "businessName": "Temporary Test Business",
  "businessType": "Retail",
  "name": "Temporary Owner",
  "email": "temporary-owner@test.com",
  "password": "TemporaryPass123!"
}
```

This request is only needed if you want to test business isolation later. It creates a separate business.

To create the actual cashier, first log back in as the original OWNER:

```http
### Login original owner
POST http://localhost:3000/auth/login
Content-Type: application/json
Origin: http://localhost:5173

{
  "email": "owner.m3@test.com",
  "password": "OwnerPass123!"
}
```

Then:

```http
### A6: Create cashier
POST http://localhost:3000/users
Content-Type: application/json
Origin: http://localhost:5173

{
  "name": "Test Cashier",
  "email": "cashier.m3@test.com",
  "password": "CashierPass123!"
}
```

Expected: `201 Created`

Verify:

- Role is `CASHIER`.
- Cashier belongs to the OWNER's business.
- Password hash is not returned.

### Test A7 — Logout

```http
### A7: Logout
POST http://localhost:3000/auth/logout
Origin: http://localhost:5173
```

Expected: `204 No Content`

Verify:

- Cookie is cleared.
- The session is revoked.

### Test A8 — Access after logout

```http
### A8: Current user after logout
GET http://localhost:3000/auth/me
```

Expected: `401 Unauthorized`

This verifies that logout invalidates the session.

---

## 3.2 Authentication and roles guard tests

These tests are important for demonstrating the difference between 401 and 403.

### Test B1 — Access products without login

```http
GET http://localhost:3000/products
```

Expected: `401 Unauthorized`

### Test B2 — Access users without login

```http
GET http://localhost:3000/users
```

Expected: `401 Unauthorized`

### Test B3 — Login as CASHIER

```http
POST http://localhost:3000/auth/login
Content-Type: application/json
Origin: http://localhost:5173

{
  "email": "cashier.m3@test.com",
  "password": "CashierPass123!"
}
```

Expected: `200 OK`

### Test B4 — CASHIER accesses products

```http
GET http://localhost:3000/products
```

Expected: `200 OK`

### Test B5 — CASHIER accesses users

```http
GET http://localhost:3000/users
```

Expected: `403 Forbidden`

### Test B6 — CASHIER creates a product

```http
POST http://localhost:3000/products
Content-Type: application/json
Origin: http://localhost:5173

{
  "name": "Unauthorized Product",
  "sku": "UNAUTH-001",
  "sellingPrice": 5.00,
  "stockQuantity": 20,
  "lowStockThreshold": 5
}
```

Expected: `403 Forbidden`

Verify the product was not created.

### Test B7 — CASHIER creates another cashier

```http
POST http://localhost:3000/users
Content-Type: application/json
Origin: http://localhost:5173

{
  "name": "Another Cashier",
  "email": "another-cashier@test.com",
  "password": "CashierPass123!"
}
```

Expected: `403 Forbidden`

**Important distinction:**

- B1 and B2 demonstrate 401 because the user is not authenticated.
- B5, B6, and B7 demonstrate 403 because the user is authenticated but lacks the OWNER role.

---

## 3.3 Product and ownership tests

Switch back to the OWNER by logging in again.

### Test C1 — Create product

```http
POST http://localhost:3000/products
Content-Type: application/json
Origin: http://localhost:5173

{
  "name": "Jasmine Rice",
  "sku": "RICE-001",
  "sellingPrice": 12.50,
  "stockQuantity": 40,
  "lowStockThreshold": 10
}
```

Expected: `201 Created`

Save the returned product ID.

### Test C2 — Get all products

```http
GET http://localhost:3000/products
```

Expected: `200 OK`

Verify that the created product appears.

### Test C3 — Get one product

Replace `PRODUCT_ID` with the actual ID.

```http
GET http://localhost:3000/products/PRODUCT_ID
```

Expected: `200 OK`

### Test C4 — Update product

```http
PATCH http://localhost:3000/products/PRODUCT_ID
Content-Type: application/json
Origin: http://localhost:5173

{
  "sellingPrice": 13.00,
  "lowStockThreshold": 8
}
```

Expected: `200 OK`

Verify updated values.

### Test C5 — Duplicate SKU

```http
POST http://localhost:3000/products
Content-Type: application/json
Origin: http://localhost:5173

{
  "name": "Another Rice",
  "sku": "RICE-001",
  "sellingPrice": 10,
  "stockQuantity": 20,
  "lowStockThreshold": 5
}
```

Expected: `409 Conflict`

### Test C6 — Invalid product data

```http
POST http://localhost:3000/products
Content-Type: application/json
Origin: http://localhost:5173

{
  "name": "A",
  "sku": "!",
  "sellingPrice": -5,
  "stockQuantity": -10,
  "lowStockThreshold": 5
}
```

Expected: `400 Bad Request`

### Test C7 — Adjust stock

```http
POST http://localhost:3000/products/PRODUCT_ID/adjust-stock
Content-Type: application/json
Origin: http://localhost:5173

{
  "quantityChange": 10,
  "reason": "Received new inventory"
}
```

Expected: `201 Created`

Verify stock increases from 40 to 50.

### Test C8 — Prevent negative stock

```http
POST http://localhost:3000/products/PRODUCT_ID/adjust-stock
Content-Type: application/json
Origin: http://localhost:5173

{
  "quantityChange": -1000,
  "reason": "Invalid stock deduction"
}
```

Expected: `422 Unprocessable Entity`

Verify stock remains unchanged.

### Test C9 — Low-stock endpoint

```http
GET http://localhost:3000/products/low-stock
```

Expected: `200 OK`

Verify products with stock at or below their low-stock threshold are returned.

### Test C10 — Delete/archive product

```http
DELETE http://localhost:3000/products/PRODUCT_ID
Origin: http://localhost:5173
```

Expected: `204 No Content`

Verify the product is archived/deactivated rather than physically deleted.

---

## 3.4 Sales and ownership tests

Create a fresh product with sufficient stock before this section if necessary.

### Test D1 — Create sale as OWNER

```http
POST http://localhost:3000/sales
Content-Type: application/json
Origin: http://localhost:5173

{
  "items": [
    {
      "productId": "PRODUCT_ID",
      "quantity": 2
    }
  ]
}
```

Expected: `201 Created`

Verify:

- Sale is created.
- `createdById` matches the OWNER.
- Sale total is calculated by the backend.
- Sale items contain the correct product and quantity.
- Product stock decreases by 2.
- Stock movement is recorded.

Save the returned sale ID.

### Test D2 — Get all sales as OWNER

```http
GET http://localhost:3000/sales
```

Expected: `200 OK`

Verify that the OWNER can see sales created by different cashiers in the same business.

### Test D3 — Get one sale

```http
GET http://localhost:3000/sales/SALE_ID
```

Expected: `200 OK`

### Test D4 — Get sale items

```http
GET http://localhost:3000/saleItems
```

Expected: `200 OK`

### Test D5 — Invalid sale quantity

```http
POST http://localhost:3000/sales
Content-Type: application/json
Origin: http://localhost:5173

{
  "items": [
    {
      "productId": "PRODUCT_ID",
      "quantity": 0
    }
  ]
}
```

Expected: `400 Bad Request`

### Test D6 — Insufficient stock

Try selling more units than are available.

Expected: `409 Conflict`

Verify stock does not change and no incomplete sale is created.

### Test D7 — Void a sale

```http
PATCH http://localhost:3000/sales/SALE_ID/void
Origin: http://localhost:5173
```

Expected: `200 OK`

Verify:

- Sale status becomes `VOIDED`.
- Product stock is restored.
- A compensating stock movement is recorded.

### Test D8 — Void the same sale again

Repeat D7.

Expected: `409 Conflict`

---

## 3.5 CASHIER ownership tests

Log in as CASHIER again.

### Test E1 — Create sale as CASHIER

Use the existing product ID:

```http
POST http://localhost:3000/sales
Content-Type: application/json
Origin: http://localhost:5173

{
  "items": [
    {
      "productId": "PRODUCT_ID",
      "quantity": 1
    }
  ]
}
```

Expected: `201 Created`

Save the returned sale ID.

### Test E2 — View sales as CASHIER

```http
GET http://localhost:3000/sales
```

Expected: `200 OK`

Verify:

- CASHIER sees their own sales.
- OWNER's sales are not included.
- Other CASHIER sales are not included.

### Test E3 — Access another user's sale

Use a sale ID created by another user.

```http
GET http://localhost:3000/sales/OTHER_USER_SALE_ID
```

Expected: `404 Not Found`

### Test E4 — Void another user's sale

```http
PATCH http://localhost:3000/sales/OTHER_USER_SALE_ID/void
Origin: http://localhost:5173
```

Expected: `404 Not Found`

Verify the other user's sale remains unchanged.

### Test E5 — Void own sale

```http
PATCH http://localhost:3000/sales/MY_SALE_ID/void
Origin: http://localhost:5173
```

Expected: `200 OK`

Verify that CASHIER can void their own sale.

### Test E6 — Stock movements

```http
GET http://localhost:3000/stockMovements
```

Expected: `200 OK`

Verify stock movement records belong to the authenticated business.

---

## 3.6 Business tenant isolation tests

Use a second OWNER registered with a different business.

Log in as the second OWNER.

### Test F1 — View products

```http
GET http://localhost:3000/products
```

Expected: `200 OK`

Verify that the first business's products are not returned.

### Test F2 — Access another business's product

```http
GET http://localhost:3000/products/FIRST_BUSINESS_PRODUCT_ID
```

Expected: `404 Not Found`

### Test F3 — Access another business's sale

```http
GET http://localhost:3000/sales/FIRST_BUSINESS_SALE_ID
```

Expected: `404 Not Found`

### Test F4 — Create product with another business's SKU

Try creating a product using an SKU already used by the first business.

Expected: Verify the actual database uniqueness behavior. If SKU uniqueness is business-scoped, this should succeed.

---

# 4. Vue UI Manual Testing

Open:

```text
http://localhost:5173
```

Test the actual interface, not just the API.

## 4.1 Landing and authentication pages

| ID    | Action                          | Expected result              | Pass |
| ----- | ------------------------------- | ---------------------------- | ---- |
| UI-01 | Open landing page               | Landing page loads           | [ ]  |
| UI-02 | Click Login                     | Login page opens             | [ ]  |
| UI-03 | Enter incorrect credentials     | Error message appears        | [ ]  |
| UI-04 | Login as OWNER                  | Redirect to products         | [ ]  |
| UI-05 | Refresh browser                 | OWNER session remains active | [ ]  |
| UI-06 | Open another tab                | Session is restored          | [ ]  |
| UI-07 | Click Logout                    | User is logged out           | [ ]  |
| UI-08 | Open `/products` after logout | Redirect to login            | [ ]  |
| UI-09 | Register a new business         | New OWNER account is created | [ ]  |

## 4.2 OWNER UI tests

Login as OWNER.

| ID    | Action               | Expected result                | Pass |
| ----- | -------------------- | ------------------------------ | ---- |
| UI-10 | Open Products        | Product list loads from API    | [ ]  |
| UI-11 | Create product       | Product appears in list        | [ ]  |
| UI-12 | Edit product         | Changes are saved              | [ ]  |
| UI-13 | Adjust stock         | Quantity updates               | [ ]  |
| UI-14 | Open product details | Stock movement history appears | [ ]  |
| UI-15 | Open Alerts          | Low-stock products appear      | [ ]  |
| UI-16 | Open Sales           | Business sales are displayed   | [ ]  |
| UI-17 | Open Admin           | Admin page loads               | [ ]  |
| UI-18 | Create cashier       | Cashier appears in staff list  | [ ]  |
| UI-19 | Deactivate cashier   | Cashier becomes inactive       | [ ]  |
| UI-20 | Activate cashier     | Cashier becomes active         | [ ]  |
| UI-21 | Logout               | Session ends                   | [ ]  |

## 4.3 CASHIER UI tests

Login as CASHIER.

| ID    | Action                | Expected result                                   | Pass |
| ----- | --------------------- | ------------------------------------------------- | ---- |
| UI-22 | Open Products         | Products are displayed                            | [ ]  |
| UI-23 | Check product actions | Owner-only create/edit/delete controls are hidden | [ ]  |
| UI-24 | Adjust stock          | Adjustment is saved                               | [ ]  |
| UI-25 | Open New Sale         | Sales screen loads                                | [ ]  |
| UI-26 | Add product to cart   | Product appears in cart                           | [ ]  |
| UI-27 | Change quantity       | Subtotal updates                                  | [ ]  |
| UI-28 | Complete sale         | Sale is saved to backend                          | [ ]  |
| UI-29 | Check stock           | Stock decreases                                   | [ ]  |
| UI-30 | Open Sales            | Only personal sales appear                        | [ ]  |
| UI-31 | Open Admin directly   | Redirected to Products                            | [ ]  |
| UI-32 | Open Alerts directly  | Redirected to Products                            | [ ]  |
| UI-33 | Logout                | Session ends                                      | [ ]  |

## 4.4 Frontend/API integration tests

These checks ensure that the UI is using the real backend.

| ID    | Action                                          | Expected result                                                                     | Pass |
| ----- | ----------------------------------------------- | ----------------------------------------------------------------------------------- | ---- |
| UI-34 | Create product in UI                            | Product appears in database/API                                                     | [ ]  |
| UI-35 | Create sale in UI                               | Sale appears in GET `/sales`                                                      | [ ]  |
| UI-36 | Refresh products page                           | Product data remains                                                                | [ ]  |
| UI-37 | Refresh sales page                              | Sales data remains                                                                  | [ ]  |
| UI-38 | Adjust stock in UI                              | Stock movement appears in API                                                       | [ ]  |
| UI-39 | Logout and login again                          | Correct user session restored                                                       | [ ]  |
| UI-40 | Deactivate logged-in cashier from OWNER account | Cashier's next protected API request returns 401 and UI handles the expired session | [ ]  |

---

# 5. Browser Developer Tools Verification

Open Chrome DevTools with `F12`.

## Network tab

Check the following:

- Login sends `POST /auth/login`.
- Login response includes `Set-Cookie`.
- Cookie is marked HttpOnly.
- Frontend requests include credentials.
- Product pages call `GET /products`.
- Sales pages call `GET /sales`.
- Creating a sale calls `POST /sales`.
- Logout calls `POST /auth/logout`.
- No mock data is used in place of real API responses.

## Application tab

Open:

`Application → Storage → Cookies → http://localhost:3000`

Verify:

- `smart-stock-session` exists after login.
- HttpOnly is enabled.
- Cookie disappears after logout.

Do not expect to read the JWT using `document.cookie`. HttpOnly prevents JavaScript access by design.

## Console tab

Check for:

- No unexpected Vue errors.
- No failed API requests.
- No unhandled promise rejections.
- No TypeScript/runtime errors.

---

# 6. API Contract Verification

Open:

```text
docs/api-contract.md
```

Check that the document describes:

- Every implemented endpoint.
- HTTP method and route.
- Whether login is required.
- Which roles are allowed.
- Successful response status.
- 401 behavior.
- 403 behavior.
- 404 behavior for inaccessible records.
- Request body fields and validation rules.
- Authentication cookie behavior.
- Logout and session revocation.
- Business ownership rules.

Compare the contract with actual responses from the REST Client tests.

Record any differences and update the contract if necessary.

---

# 7. Final Automated Verification

After manual testing, run the automated checks.

### Backend

```bash
cd api

npm test
npm run test:e2e
npm run build
```

### Frontend

```bash
cd frontend

npm run type-check
npm run test:unit -- --run
npm run build
```

Expected:

- All relevant backend tests pass.
- E2E authentication and authorization tests pass.
- Frontend tests pass.
- TypeScript checks pass.
- Production builds complete successfully.

---

# 8. M3 Final Completion Checklist

| Requirement                           | Verification                                      | Pass |
| ------------------------------------- | ------------------------------------------------- | ---- |
| 1. User model and relations           | Prisma schema and database                        | [ ]  |
| 2. Argon2 and JWT                     | Register, login, cookie and logout                | [ ]  |
| 2. JWT guard                          | Unauthenticated request returns 401               | [ ]  |
| 2. Roles guard                        | CASHIER accessing OWNER-only endpoint returns 403 | [ ]  |
| 3. Ownership checks                   | Cross-user and cross-business tests               | [ ]  |
| 4. Auth store                         | Login and session restoration                     | [ ]  |
| 4. Centralized token/session handling | HttpOnly cookie and API client                    | [ ]  |
| 4. Login page                         | Login success and failure                         | [ ]  |
| 4. Route guards                       | Direct URL access and role redirects              | [ ]  |
| 4. Real API integration               | UI changes persist in backend                     | [ ]  |
| 5. API contract                       | Routes, roles, 401 and 403 documented             | [ ]  |
| Final                                 | Backend tests and builds                          | [ ]  |
| Final                                 | Frontend tests and builds                         | [ ]  |
| Final                                 | Three-minute classroom demonstration              | [ ]  |

---

# 9. Classroom Demonstration Plan (3 Minutes)

| Time       | Demonstration                                       |
| ---------- | --------------------------------------------------- |
| 0:00–0:30 | Login as OWNER and show the authenticated dashboard |
| 0:30–1:00 | Show product management and create a cashier        |
| 1:00–1:40 | Login as CASHIER and complete a sale                |
| 1:40–2:10 | Show that CASHIER can see only personal sales       |
| 2:10–2:40 | Demonstrate OWNER-only restrictions and HTTP 403    |
| 2:40–3:00 | Demonstrate unauthenticated request and HTTP 401    |

## Important testing notes

1. Use test accounts and test products, not real business data.
2. Record actual response statuses instead of assuming that every test passes.
3. When switching between OWNER and CASHIER in REST Client, log in with the new account so the cookie represents the correct user.
4. Keep generated product IDs, sale IDs, and user IDs for subsequent tests.
5. Check the database or API after every important mutation.
6. Do not consider a hidden frontend button sufficient security. Verify the backend also rejects unauthorized requests.
7. The current `UpdateProductDto` allows `stockQuantity` to be updated through `PATCH /products/:id`. Record this as an inventory-integrity issue to review: ordinary product editing should not bypass the dedicated stock adjustment and movement-history workflow.

**M3 is ready for submission only after the relevant manual tests, automated checks, and final API contract review have been completed and recorded.**
