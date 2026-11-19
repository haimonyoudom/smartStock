# SmartStock API

SmartStock is a multi-tenant inventory and sales API for small businesses.
The NestJS backend stores businesses, users, products, sales, sale items, and
stock movements in PostgreSQL through Prisma. Every protected business query is
scoped to the authenticated user's `businessId`.

## Technology stack

- NestJS 12 and TypeScript
- Prisma ORM 7.10.1
- PostgreSQL 17 with the Prisma PostgreSQL adapter
- Cookie-based session authentication with bcrypt password hashes
- Vitest and Supertest

## Prerequisites

- Node.js 24 or newer
- npm

## Installation

```bash
cd api
npm install
copy .env.example .env
```

## Environment configuration

The development defaults are safe for local use:

```dotenv
DATABASE_URL="postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock"
PORT=3000
FRONTEND_ORIGIN="http://localhost:5173"
COOKIE_SECURE=false
```

Do not commit production credentials or a production database URL. Set
`COOKIE_SECURE=true` when serving the API over HTTPS.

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

```bash
npm run test
npm run test:e2e
npm run lint
```

## Authentication

`POST /auth/register` and `POST /auth/login` set an HTTP-only
`smart-stock-session` cookie. Send that cookie with subsequent requests.
Registration creates the owner and business atomically. Passwords are never
returned by the API.
