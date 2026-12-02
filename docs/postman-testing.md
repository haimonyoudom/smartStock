# SmartStock M2 — Postman Testing Guide

This guide covers every endpoint that must work for Milestone 2.  
Follow the steps **in order** — later tests reuse IDs from earlier responses.

---

## Setup

### Base URL
Create a Postman **Environment** variable:

| Variable | Value |
|---|---|
| `base_url` | `http://localhost:3000` |

Use `{{base_url}}` in every request URL.

### Cookie handling
- In Postman go to **Settings → General → Automatically follow redirects → ON**
- Make sure **"Send cookies"** is enabled (Postman manages the `smart-stock-session` cookie automatically after login)
- Select **Body → raw → JSON** for every request that sends a body
- Set `Content-Type: application/json` header on every POST / PATCH

### Start the API
```bash
cd api
npm run start:dev
```

---

## Step 0 — Register (create a fresh owner + business)

> Skip if you already seeded with `npm run db:seed`. Use Step 1 instead.

**POST** `{{base_url}}/auth/register`

```json
{
  "name": "Test Owner",
  "email": "owner@test.local",
  "password": "SmartStock123!",
  "businessName": "Test Shop",
  "businessType": "Retail"
}
```

| Check | Expected |
|---|---|
| Status | `201 Created` |
| Body has `user.id` | ✅ |
| Body has `user.role` = `"OWNER"` | ✅ |
| Body has `user.business.name` = `"Test Shop"` | ✅ |
| Password **not** in response | ✅ |
| Cookie `smart-stock-session` set | ✅ (check Postman **Cookies** tab) |

---

## Step 1 — Login as Owner (seed data)

**POST** `{{base_url}}/auth/login`

```json
{
  "email": "owner@riverside.test",
  "password": "SmartStock123!"
}
```

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Body has `user.id` | ✅ Save as `OWNER_ID` |
| Body has `user.role` = `"OWNER"` | ✅ |
| Body has `user.business` object | ✅ |
| Cookie `smart-stock-session` set | ✅ |

> **Save** `user.id` as `OWNER_ID` and `user.business.id` as `BUSINESS_ID`.

---

## Step 2 — Login: error cases

### 2a. Wrong password → 401
**POST** `{{base_url}}/auth/login`
```json
{ "email": "owner@riverside.test", "password": "wrongpassword" }
```
Expected: `401 Unauthorized`

### 2b. Missing field → 400
**POST** `{{base_url}}/auth/login`
```json
{ "email": "owner@riverside.test" }
```
Expected: `400 Bad Request`

### 2c. Bad email format → 400
**POST** `{{base_url}}/auth/login`
```json
{ "email": "not-an-email", "password": "SmartStock123!" }
```
Expected: `400 Bad Request`

---

## Step 3 — Auth: check session

**GET** `{{base_url}}/auth/me`  
*(No body — Postman sends the cookie automatically)*

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Response includes `id`, `email`, `role`, `business` | ✅ |

---

## Step 4 — Users (OWNER only)

### 4a. List all users
**GET** `{{base_url}}/users`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Response is an array | ✅ |
| Each user has `id`, `name`, `email`, `role`, `active` | ✅ |
| No `passwordHash` field | ✅ |

### 4b. Get one user
**GET** `{{base_url}}/users/{{OWNER_ID}}`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| `role` = `"OWNER"` | ✅ |

### 4c. User not found → 404
**GET** `{{base_url}}/users/does-not-exist`

Expected: `404 Not Found`

### 4d. Create a cashier
**POST** `{{base_url}}/users`
```json
{
  "name": "New Cashier",
  "email": "cashier2@riverside.test",
  "password": "SmartStock123!"
}
```

| Check | Expected |
|---|---|
| Status | `201 Created` |
| `role` = `"CASHIER"` | ✅ |
| Save `id` as `CASHIER_ID` | ✅ |

### 4e. Duplicate cashier email → 409
**POST** `{{base_url}}/users`
```json
{
  "name": "Dupe",
  "email": "cashier2@riverside.test",
  "password": "SmartStock123!"
}
```
Expected: `409 Conflict`

### 4f. Deactivate cashier
**PATCH** `{{base_url}}/users/{{CASHIER_ID}}`
```json
{ "active": false }
```

| Check | Expected |
|---|---|
| Status | `200 OK` |
| `active` = `false` | ✅ |

---

## Step 5 — Products

### 5a. List all products
**GET** `{{base_url}}/products`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Response is an array | ✅ |
| Each item has `id`, `name`, `sku`, `sellingPrice`, `stockQuantity`, `lowStockThreshold`, `active` | ✅ |

> **Save** the first product's `id` as `PRODUCT_ID`.  
> **Save** the seed product `seed-product-rice` as `RICE_ID`.

### 5b. Get one product
**GET** `{{base_url}}/products/{{PRODUCT_ID}}`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Fields match seed data | ✅ |

### 5c. Product not found → 404
**GET** `{{base_url}}/products/does-not-exist`

Expected: `404 Not Found`

### 5d. Low-stock products
**GET** `{{base_url}}/products/low-stock`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Each product: `stockQuantity <= lowStockThreshold` | ✅ |

### 5e. Create product (happy path)
**POST** `{{base_url}}/products`
```json
{
  "name": "Mango Juice 1L",
  "sku": "MANGO-1L",
  "sellingPrice": 2.50,
  "stockQuantity": 20,
  "lowStockThreshold": 5
}
```

| Check | Expected |
|---|---|
| Status | `201 Created` |
| Body has `id` (server-generated) | ✅ |
| `active` = `true` (default) | ✅ |
| Save `id` as `NEW_PRODUCT_ID` | ✅ |

### 5f. Create product — validation errors → 400
**POST** `{{base_url}}/products`
```json
{
  "name": "X",
  "sku": "A",
  "sellingPrice": 0,
  "stockQuantity": -1,
  "lowStockThreshold": -1
}
```
Expected: `400 Bad Request`

### 5g. Duplicate SKU → 409
**POST** `{{base_url}}/products`
```json
{
  "name": "Rice Dupe",
  "sku": "RICE-5KG",
  "sellingPrice": 10.00,
  "stockQuantity": 5,
  "lowStockThreshold": 2
}
```
Expected: `409 Conflict`

### 5h. Update product
**PATCH** `{{base_url}}/products/{{NEW_PRODUCT_ID}}`
```json
{
  "sellingPrice": 2.75,
  "lowStockThreshold": 8
}
```

| Check | Expected |
|---|---|
| Status | `200 OK` |
| `sellingPrice` = `2.75` | ✅ |
| `lowStockThreshold` = `8` | ✅ |

### 5i. Update — empty body → 400
**PATCH** `{{base_url}}/products/{{NEW_PRODUCT_ID}}`
```json
{}
```
Expected: `400 Bad Request`

### 5j. Deactivate product (soft delete)
**DELETE** `{{base_url}}/products/{{NEW_PRODUCT_ID}}`

| Check | Expected |
|---|---|
| Status | `204 No Content`; product is preserved with `active: false` |
| Body is empty | ✅ |

### 5k. Confirm archived product remains readable
**GET** `{{base_url}}/products/{{NEW_PRODUCT_ID}}`

Expected: `200 OK` with `active: false`.

---

## Step 6 — Stock Adjustment

### 6a. Restock (positive quantity)
**POST** `{{base_url}}/products/seed-product-rice/adjust-stock`
```json
{
  "quantityChange": 10,
  "reason": "New delivery from supplier"
}
```

| Check | Expected |
|---|---|
| Status | `201 Created` |
| Response is the updated `Product` | ✅ |
| `stockQuantity` increased by 10 | ✅ |

> Note the new `stockQuantity` value — you'll use it to test oversell.

### 6b. Deduct stock (negative quantity)
**POST** `{{base_url}}/products/seed-product-rice/adjust-stock`
```json
{
  "quantityChange": -3,
  "reason": "Damaged items removed"
}
```

| Check | Expected |
|---|---|
| Status | `201 Created` |
| `stockQuantity` decreased by 3 | ✅ |

### 6c. Stock would go negative → 422
**POST** `{{base_url}}/products/seed-product-rice/adjust-stock`
```json
{
  "quantityChange": -9999,
  "reason": "Should fail"
}
```
Expected: `422 Unprocessable Entity`

### 6d. Invalid adjust body → 400
**POST** `{{base_url}}/products/seed-product-rice/adjust-stock`
```json
{
  "quantityChange": 0,
  "reason": "X"
}
```
Expected: `400 Bad Request` *(quantityChange must be non-zero; reason must be ≥ 2 chars)*

---

## Step 7 — Stock Movements

### 7a. List all movements
**GET** `{{base_url}}/stockMovements`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Each item has `id`, `productId`, `userId`, `movementType`, `quantityChange`, `createdAt` | ✅ |
| At least the seed movement + adjustments from Step 6 are present | ✅ |
| Ordered by `createdAt desc` | ✅ |

### 7b. Filter by product
**GET** `{{base_url}}/stockMovements?productId=seed-product-rice`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| All items have `productId` = `"seed-product-rice"` | ✅ |

### 7c. Filter — unknown product returns 404
**GET** `{{base_url}}/stockMovements?productId=does-not-exist`

Expected: `404 Not Found`

---

## Step 8 — Sales

### 8a. Create a sale (happy path)
**POST** `{{base_url}}/sales`
```json
{
  "items": [
    { "productId": "seed-product-rice", "quantity": 2 },
    { "productId": "seed-product-coffee", "quantity": 1 }
  ]
}
```

| Check | Expected |
|---|---|
| Status | `201 Created` |
| Body has `id`, `saleDate`, `totalAmount`, `saleNumber`, `status` | ✅ |
| `totalAmount` = `(12.50 × 2) + (6.75 × 1)` = **`31.75`** | ✅ |
| `items` array included with `unitPrice` and `subtotal` per item | ✅ |
| Save `id` as `SALE_ID` | ✅ |

### 8b. Verify stock was deducted
**GET** `{{base_url}}/products/seed-product-rice`

| Check | Expected |
|---|---|
| `stockQuantity` decreased by 2 compared to Step 6 result | ✅ |

### 8c. Verify stock movement created
**GET** `{{base_url}}/stockMovements?productId=seed-product-rice`

| Check | Expected |
|---|---|
| A new `SALE` movement with `quantityChange: -2` is in the list | ✅ |

### 8d. Insufficient stock → 409
**POST** `{{base_url}}/sales`
```json
{
  "items": [
    { "productId": "seed-product-rice", "quantity": 9999 }
  ]
}
```
Expected: `409 Conflict`

> **Verify rollback**: Check rice stock again — it must be unchanged from 8b.

### 8e. Unknown product → 404
**POST** `{{base_url}}/sales`
```json
{
  "items": [
    { "productId": "does-not-exist", "quantity": 1 }
  ]
}
```
Expected: `404 Not Found`

### 8f. Empty items → 400
**POST** `{{base_url}}/sales`
```json
{ "items": [] }
```
Expected: `400 Bad Request`

### 8g. List all sales
**GET** `{{base_url}}/sales`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| At least the sale from 8a is in the list | ✅ |
| Ordered by `saleDate desc` | ✅ |

### 8h. Get one sale
**GET** `{{base_url}}/sales/{{SALE_ID}}`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Matches the sale created in 8a | ✅ |

### 8i. Sale not found → 404

**GET** `{{base_url}}/sales/does-not-exist`

Expected: `404 Not Found`

### 8j. Void a sale and restore stock
**PATCH** `{{base_url}}/sales/{{SALE_ID}}/void`

Expected: `200 OK` — `status` is `VOIDED`; stock is restored and a positive
adjustment movement is recorded. Repeating the request returns `409 Conflict`.

---

## Step 9 — Sale Items

### 9a. All sale items
**GET** `{{base_url}}/saleItems`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Each item has `id`, `saleId`, `productId`, `quantity`, `unitPrice`, `subtotal` | ✅ |

### 9b. Items for a specific sale
**GET** `{{base_url}}/saleItems?saleId={{SALE_ID}}`

| Check | Expected |
|---|---|
| Status | `200 OK` |
| Returns 2 items (rice + coffee) | ✅ |
| Rice item: `quantity: 2`, `unitPrice: 12.50`, `subtotal: 25.00` | ✅ |
| Coffee item: `quantity: 1`, `unitPrice: 6.75`, `subtotal: 6.75` | ✅ |

### 9c. Unknown saleId → 404
**GET** `{{base_url}}/saleItems?saleId=does-not-exist`

Expected: `404 Not Found`

---

## Step 10 — Auth: Cashier restrictions

### 10a. Login as cashier
**POST** `{{base_url}}/auth/login`
```json
{
  "email": "cashier@riverside.test",
  "password": "SmartStock123!"
}
```
Expected: `200 OK` — save the cookie

### 10b. Cashier cannot list users → 403
**GET** `{{base_url}}/users`

Expected: `403 Forbidden`

### 10c. Cashier cannot create product → 403
**POST** `{{base_url}}/products`
```json
{
  "name": "Should Fail",
  "sku": "FAIL-01",
  "sellingPrice": 1.00,
  "stockQuantity": 1,
  "lowStockThreshold": 1
}
```
Expected: `403 Forbidden`

### 10d. Cashier can list products → 200
**GET** `{{base_url}}/products`

Expected: `200 OK`

### 10e. Cashier can create a sale → 201
**POST** `{{base_url}}/sales`
```json
{
  "items": [
    { "productId": "seed-product-coffee", "quantity": 1 }
  ]
}
```
Expected: `201 Created`

---

## Step 11 — Logout

**POST** `{{base_url}}/auth/logout`

| Check | Expected |
|---|---|
| Status | `204 No Content` |
| Cookie `smart-stock-session` cleared | ✅ |

### 11a. Protected route after logout → 401
**GET** `{{base_url}}/products`

Expected: `401 Unauthorized`

---

## Recommended Postman Collection Order

```
0.  POST  /auth/register          → (or skip: use seed)
1.  POST  /auth/login             → owner login ✅
2.  GET   /auth/me                → check session ✅
3.  GET   /users                  → list users ✅
4.  POST  /users                  → create cashier ✅
5.  GET   /products               → list products ✅
6.  POST  /products               → create product ✅
7.  PATCH /products/:id           → update product ✅
8.  GET   /products/low-stock     → low stock check ✅
9.  POST  /products/:id/adjust-stock → restock ✅
10. GET   /stockMovements         → list movements ✅
11. POST  /sales                  → create sale ✅
12. GET   /sales                  → list sales ✅
13. GET   /sales/:id              → get one sale ✅
14. GET   /saleItems?saleId=:id   → sale items ✅
15. POST  /auth/login             → cashier login ✅
16. GET   /users                  → 403 check ✅
17. POST  /sales                  → cashier sale ✅
18. POST  /auth/logout            → logout ✅
19. GET   /products               → 401 check ✅
20. DELETE /products/:id          → deactivate product ✅
```

---

## Quick Error-Code Cheat Sheet

| Code | When |
|---|---|
| `200 OK` | Successful read or update |
| `201 Created` | Successful create (product, sale, cashier, register) |
| `204 No Content` | Successful delete or logout |
| `400 Bad Request` | Missing / invalid fields in request body |
| `401 Unauthorized` | Not logged in or session expired |
| `403 Forbidden` | Logged in but wrong role (Cashier trying owner routes) |
| `404 Not Found` | Resource ID does not exist in this business |
| `409 Conflict` | Duplicate SKU / email, or insufficient stock for a sale |
| `422 Unprocessable Entity` | Stock adjustment would make quantity negative |
