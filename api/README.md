# Vendra API

Vendra is an inventory and sales management API for small businesses.
The NestJS backend stores businesses, users, products, sales, sale items, and
stock movements in PostgreSQL through Prisma. Every protected business query is
scoped to the authenticated user's `businessId`.

## Technology stack

- NestJS 12 and TypeScript
- Prisma ORM 7.10.1
- PostgreSQL 17 with the Prisma PostgreSQL adapter
- Argon2id password hashes and signed JWT authentication in an HttpOnly cookie
- Vitest and Supertest

## Prerequisites

- Node.js 24 or newer
- npm

## Installation

```bash
cd api
npm install
cp .env.example .env
```

## Environment configuration

The development defaults are safe for local use:

```dotenv
DATABASE_URL="postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock"
PORT=3000
FRONTEND_ORIGIN="http://localhost:5173"
COOKIE_SECURE=false
JWT_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
```

Do not commit production credentials or a production database URL. Set
`COOKIE_SECURE=true` when serving the API over HTTPS. Set `JWT_SECRET` to a
cryptographically random value of at least 32 characters and keep it private.

## Database and Prisma setup

Start PostgreSQL from the repository root:

```bash
docker compose up -d postgres
docker compose ps
```

Stop it with:

```bash
docker compose down
```

Use `docker compose down -v` only to permanently remove the local PostgreSQL
volume and all database data.

From `api/`, initialize and migrate the database:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
```

The Prisma 7 configuration is in [`prisma.config.ts`](./prisma.config.ts).
Migrations are stored in [`prisma/migrations/`](./prisma/migrations/).

## Development seed data

Run the repeatable development seed with:

```bash
npm run db:seed
```

This creates two businesses, owners, cashiers, products, sales, sale items,
and stock movements. All seed users use the development-only password
`SmartStock123!`; never use it outside local development.

## Running the API

```bash
npm run start:dev
```

For a production build:

```bash
npm run build
npm run start:prod
```

The API listens at `http://localhost:3000` by default. The REST routes and
request/response rules are documented in
[`docs/api-contract.md`](../docs/api-contract.md).

## Testing

Unit tests do not require a database. E2E tests require the isolated
`smartstock_test` PostgreSQL database and `TEST_DATABASE_URL`; they refuse to
fall back to the development database. Follow
[`docs/backend-testing.md`](../docs/testing/backend-testing.md) before running them.

```bash
npm run test
npm run test:e2e
npm run build
npm run lint
```

The Prisma schema is documented in
[`docs/erd.md`](../docs/erd.md), and endpoint request/response behavior is
documented in [`docs/api-contract.md`](../docs/api-contract.md). The manual
Postman walkthrough is in
[`docs/postman-testing.md`](../docs/testing/postman-testing.md).

## Authentication

`POST /auth/register` and `POST /auth/login` issue a signed, seven-day JWT in
the HTTP-only `smart-stock-session` cookie. The JWT references a database
session so logout and account deactivation invalidate it immediately. Send the
cookie with subsequent requests. Registration creates the owner and business
atomically. New passwords use Argon2id; legacy bcrypt hashes are upgraded to
Argon2id after a successful login. Passwords are never returned by the API.
